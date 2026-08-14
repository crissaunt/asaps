from datetime import datetime, time
import random
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select, func, or_

from backend.auth import get_current_admin, hash_password
from backend.database import get_session
from backend.models import Student, Transaction, AdminUser, FeeType
from backend.schemas import (
    DashboardSummary,
    PaymentResponse,
    CollectionReportResponse,
    StudentResponse,
    StudentCreate,
    StudentUpdate,
    StudentResetPin,
    FeeTypeResponse,
    FeeTypeCreate,
    FeeTypeUpdate,
    ManualTransactionCreate,
)

router = APIRouter(prefix="/api/admin", tags=["Admin Dashboard"])


def _generate_receipt_number() -> str:
    date_str = datetime.now().strftime("%Y%m%d")
    suffix = random.randint(1000, 9999)
    return f"OR-{date_str}-{suffix}"


def _build_payment_response(tx: Transaction, student: Optional[Student]) -> PaymentResponse:
    return PaymentResponse(
        id=tx.id,
        receipt_number=tx.receipt_number,
        student_id=student.id if student else tx.student_id,
        student_name=student.full_name if student else "Unknown Student",
        grade_section=f"{student.grade} - {student.section}" if student else "N/A",
        lrn=student.lrn if student else "N/A",
        fee_name=tx.fee_name,
        amount_paid=tx.amount_paid,
        amount_applied=tx.amount_applied,
        excess_to_credits=tx.excess_to_credits,
        previous_balance=tx.previous_balance,
        new_balance=tx.new_balance,
        previous_credits=tx.previous_credits,
        new_credits=tx.new_credits,
        payment_type=tx.payment_type,
        payment_status=tx.payment_status,
        installment_number=tx.installment_number,
        is_fully_paid=tx.is_fully_paid,
        created_at=tx.created_at,
    )


# ═══════════════════════════════════════════════════════════════════════════════
# DASHBOARD OVERVIEW & REPORTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/dashboard", response_model=DashboardSummary)
def get_dashboard_summary(
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Retrieve real-time summary statistics for the Admin Dashboard."""
    now = datetime.now()
    today_start = datetime.combine(now.date(), time.min)
    today_end = datetime.combine(now.date(), time.max)

    # Today's total collection
    today_collection_stmt = select(func.coalesce(func.sum(Transaction.amount_paid), 0.0)).where(
        Transaction.created_at >= today_start,
        Transaction.created_at <= today_end,
        Transaction.payment_status == "SUCCESS",
    )
    todays_collection = float(session.exec(today_collection_stmt).one())

    # Today's total transaction count
    today_tx_count_stmt = select(func.count(Transaction.id)).where(
        Transaction.created_at >= today_start,
        Transaction.created_at <= today_end,
        Transaction.payment_status == "SUCCESS",
    )
    todays_transactions = session.exec(today_tx_count_stmt).one()

    # Total registered students count
    total_students_stmt = select(func.count(Student.id))
    total_students = session.exec(total_students_stmt).one()

    # Total unpaid balance across all students
    unpaid_balance_stmt = select(func.coalesce(func.sum(Student.account_balance), 0.0))
    unpaid_balance = float(session.exec(unpaid_balance_stmt).one())

    # Recent transactions
    recent_tx_stmt = select(Transaction, Student).outerjoin(
        Student, Transaction.student_id == Student.id
    ).order_by(Transaction.created_at.desc()).limit(10)
    
    results = session.exec(recent_tx_stmt).all()
    recent_responses = [_build_payment_response(tx, student) for tx, student in results]

    return DashboardSummary(
        todays_collection=todays_collection,
        todays_transactions=todays_transactions,
        total_students=total_students,
        unpaid_balance=unpaid_balance,
        recent_transactions=recent_responses,
    )


@router.get("/reports/daily", response_model=CollectionReportResponse)
def get_daily_collection_report(
    report_date: Optional[str] = Query(None, description="Date format YYYY-MM-DD"),
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Generate Daily Collection Report for printing or viewing."""
    if report_date:
        target_date = datetime.strptime(report_date, "%Y-%m-%d").date()
    else:
        target_date = datetime.now().date()

    day_start = datetime.combine(target_date, time.min)
    day_end = datetime.combine(target_date, time.max)

    query = (
        select(Transaction, Student)
        .outerjoin(Student, Transaction.student_id == Student.id)
        .where(
            Transaction.created_at >= day_start,
            Transaction.created_at <= day_end,
            Transaction.payment_status == "SUCCESS",
        )
        .order_by(Transaction.created_at.asc())
    )

    results = session.exec(query).all()
    tx_responses = [_build_payment_response(tx, student) for tx, student in results]
    total_collection = sum(tx.amount_paid for tx, _ in results)

    return CollectionReportResponse(
        report_date=target_date.strftime("%Y-%m-%d"),
        total_transactions=len(results),
        total_collection=total_collection,
        transactions=tx_responses,
    )


# ═══════════════════════════════════════════════════════════════════════════════
# TRANSACTIONS CRUD
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/transactions", response_model=List[PaymentResponse])
def get_transactions(
    search: Optional[str] = Query(None, description="Search by student name, LRN, or receipt number"),
    payment_type: Optional[str] = Query(None, description="Filter by FULL_PAYMENT or INSTALLMENT"),
    payment_status: Optional[str] = Query(None, description="Filter by SUCCESS or CANCELLED"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Search and filter transactions history."""
    query = select(Transaction, Student).outerjoin(Student, Transaction.student_id == Student.id)

    if search:
        search_pattern = f"%{search.strip()}%"
        query = query.where(
            or_(
                Student.first_name.like(search_pattern),
                Student.last_name.like(search_pattern),
                Student.lrn.like(search_pattern),
                Transaction.receipt_number.like(search_pattern),
                Transaction.fee_name.like(search_pattern),
            )
        )

    if payment_type:
        query = query.where(Transaction.payment_type == payment_type)

    if payment_status:
        query = query.where(Transaction.payment_status == payment_status)

    query = query.order_by(Transaction.created_at.desc()).offset(offset).limit(limit)
    results = session.exec(query).all()

    return [_build_payment_response(tx, student) for tx, student in results]


@router.get("/transactions/{transaction_id}", response_model=PaymentResponse)
def get_transaction_detail(
    transaction_id: int,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Get single transaction detail."""
    tx = session.get(Transaction, transaction_id)
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    student = session.get(Student, tx.student_id)
    return _build_payment_response(tx, student)


@router.post("/transactions", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
def create_manual_transaction(
    payload: ManualTransactionCreate,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Admin record manual transaction / cashier payment."""
    student = session.get(Student, payload.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    fee_name = payload.fee_name or "General Assessment"
    if payload.fee_type_id:
        fee_type = session.get(FeeType, payload.fee_type_id)
        if fee_type:
            fee_name = fee_type.name

    prev_balance = student.account_balance
    prev_credits = student.credits

    # Calculate application
    amount_paid = payload.amount_paid
    if amount_paid >= prev_balance:
        amount_applied = prev_balance
        excess = amount_paid - prev_balance
        new_balance = 0.0
        new_credits = prev_credits + excess
        is_fully_paid = True
        payment_type = "FULL_PAYMENT"
    else:
        amount_applied = amount_paid
        excess = 0.0
        new_balance = prev_balance - amount_paid
        new_credits = prev_credits
        is_fully_paid = False
        payment_type = payload.payment_type or "INSTALLMENT"

    student.account_balance = new_balance
    student.credits = new_credits
    student.updated_at = datetime.now()
    session.add(student)

    tx = Transaction(
        receipt_number=_generate_receipt_number(),
        student_id=student.id,
        fee_type_id=payload.fee_type_id,
        fee_name=fee_name,
        amount_paid=amount_paid,
        amount_applied=amount_applied,
        excess_to_credits=excess,
        previous_balance=prev_balance,
        new_balance=new_balance,
        previous_credits=prev_credits,
        new_credits=new_credits,
        payment_type=payment_type,
        payment_status="SUCCESS",
        installment_number=1,
        is_fully_paid=is_fully_paid,
        created_at=datetime.now(),
    )
    session.add(tx)
    session.commit()
    session.refresh(tx)

    return _build_payment_response(tx, student)


@router.put("/transactions/{transaction_id}/void", response_model=PaymentResponse)
def void_transaction(
    transaction_id: int,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Void/Cancel a transaction and rollback student balance/credits."""
    tx = session.get(Transaction, transaction_id)
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if tx.payment_status == "CANCELLED":
        raise HTTPException(status_code=400, detail="Transaction is already voided/cancelled")

    student = session.get(Student, tx.student_id)
    if student:
        # Rollback student balance: add back amount_applied, remove excess credits
        student.account_balance += tx.amount_applied
        student.credits = max(0.0, student.credits - tx.excess_to_credits)
        student.updated_at = datetime.now()
        session.add(student)

    tx.payment_status = "CANCELLED"
    session.add(tx)
    session.commit()
    session.refresh(tx)

    return _build_payment_response(tx, student)


@router.delete("/transactions/{transaction_id}", status_code=status.HTTP_200_OK)
def delete_transaction(
    transaction_id: int,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Delete a transaction record."""
    tx = session.get(Transaction, transaction_id)
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    session.delete(tx)
    session.commit()
    return {"success": True, "message": f"Transaction #{tx.receipt_number} deleted successfully"}


# ═══════════════════════════════════════════════════════════════════════════════
# STUDENTS CRUD
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/students", response_model=List[StudentResponse])
def get_all_students(
    search: Optional[str] = Query(None, description="Search by name, LRN, QR code, grade"),
    grade: Optional[str] = Query(None, description="Filter by grade"),
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Fetch list of all registered students with optional search & filter."""
    statement = select(Student)
    if search:
        search_pattern = f"%{search.strip()}%"
        statement = statement.where(
            or_(
                Student.first_name.like(search_pattern),
                Student.last_name.like(search_pattern),
                Student.lrn.like(search_pattern),
                Student.qr_code.like(search_pattern),
                Student.grade.like(search_pattern),
                Student.section.like(search_pattern),
            )
        )
    if grade:
        statement = statement.where(Student.grade == grade)

    statement = statement.order_by(Student.last_name.asc(), Student.first_name.asc())
    students = session.exec(statement).all()
    return [
        StudentResponse(
            id=s.id,
            qr_code=s.qr_code,
            lrn=s.lrn,
            first_name=s.first_name,
            last_name=s.last_name,
            full_name=s.full_name,
            grade=s.grade,
            section=s.section,
            photo_url=s.photo_url,
            account_balance=s.account_balance,
            credits=s.credits,
        )
        for s in students
    ]


@router.post("/students", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
def create_student(
    payload: StudentCreate,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Add a new student account."""
    # Check LRN uniqueness
    existing_lrn = session.exec(select(Student).where(Student.lrn == payload.lrn.strip())).first()
    if existing_lrn:
        raise HTTPException(status_code=400, detail=f"A student with LRN '{payload.lrn}' already exists.")

    # QR Code generation if not provided
    qr_code = payload.qr_code.strip() if payload.qr_code else f"STU-{datetime.now().year}-{random.randint(1000, 9999)}"
    existing_qr = session.exec(select(Student).where(Student.qr_code == qr_code)).first()
    if existing_qr:
        raise HTTPException(status_code=400, detail=f"QR Code '{qr_code}' is already assigned to another student.")

    hashed_pw = hash_password(payload.initial_pin.strip()) if payload.initial_pin else None

    student = Student(
        qr_code=qr_code,
        lrn=payload.lrn.strip(),
        first_name=payload.first_name.strip(),
        last_name=payload.last_name.strip(),
        grade=payload.grade.strip(),
        section=payload.section.strip(),
        photo_url=payload.photo_url.strip() if payload.photo_url else None,
        account_balance=max(0.0, float(payload.account_balance)),
        credits=max(0.0, float(payload.credits)),
        hashed_password=hashed_pw,
        created_at=datetime.now(),
        updated_at=datetime.now(),
    )
    session.add(student)
    session.commit()
    session.refresh(student)

    return StudentResponse(
        id=student.id,
        qr_code=student.qr_code,
        lrn=student.lrn,
        first_name=student.first_name,
        last_name=student.last_name,
        full_name=student.full_name,
        grade=student.grade,
        section=student.section,
        photo_url=student.photo_url,
        account_balance=student.account_balance,
        credits=student.credits,
    )


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student_detail(
    student_id: int,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Get single student details."""
    student = session.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return StudentResponse(
        id=student.id,
        qr_code=student.qr_code,
        lrn=student.lrn,
        first_name=student.first_name,
        last_name=student.last_name,
        full_name=student.full_name,
        grade=student.grade,
        section=student.section,
        photo_url=student.photo_url,
        account_balance=student.account_balance,
        credits=student.credits,
    )


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: int,
    payload: StudentUpdate,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Update student information."""
    student = session.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    if payload.lrn and payload.lrn.strip() != student.lrn:
        existing = session.exec(select(Student).where(Student.lrn == payload.lrn.strip())).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"LRN '{payload.lrn}' is already used.")
        student.lrn = payload.lrn.strip()

    if payload.qr_code and payload.qr_code.strip() != student.qr_code:
        existing = session.exec(select(Student).where(Student.qr_code == payload.qr_code.strip())).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"QR Code '{payload.qr_code}' is already used.")
        student.qr_code = payload.qr_code.strip()

    if payload.first_name is not None:
        student.first_name = payload.first_name.strip()
    if payload.last_name is not None:
        student.last_name = payload.last_name.strip()
    if payload.grade is not None:
        student.grade = payload.grade.strip()
    if payload.section is not None:
        student.section = payload.section.strip()
    if payload.photo_url is not None:
        student.photo_url = payload.photo_url.strip() or None
    if payload.account_balance is not None:
        student.account_balance = max(0.0, float(payload.account_balance))
    if payload.credits is not None:
        student.credits = max(0.0, float(payload.credits))

    student.updated_at = datetime.now()
    session.add(student)
    session.commit()
    session.refresh(student)

    return StudentResponse(
        id=student.id,
        qr_code=student.qr_code,
        lrn=student.lrn,
        first_name=student.first_name,
        last_name=student.last_name,
        full_name=student.full_name,
        grade=student.grade,
        section=student.section,
        photo_url=student.photo_url,
        account_balance=student.account_balance,
        credits=student.credits,
    )


@router.delete("/students/{student_id}", status_code=status.HTTP_200_OK)
def delete_student(
    student_id: int,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Delete a student and their transactions."""
    student = session.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Delete student transactions
    tx_statement = select(Transaction).where(Transaction.student_id == student_id)
    transactions = session.exec(tx_statement).all()
    for tx in transactions:
        session.delete(tx)

    session.delete(student)
    session.commit()
    return {"success": True, "message": f"Student '{student.full_name}' and associated transactions removed."}


@router.post("/students/{student_id}/reset-pin")
def reset_student_pin(
    student_id: int,
    payload: StudentResetPin,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Reset or clear student PIN."""
    student = session.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    if payload.new_pin and payload.new_pin.strip():
        student.hashed_password = hash_password(payload.new_pin.strip())
        msg = "Student PIN updated successfully."
    else:
        student.hashed_password = None
        msg = "Student PIN cleared. Student will be prompted for first-time PIN setup on next scan."

    student.updated_at = datetime.now()
    session.add(student)
    session.commit()
    return {"success": True, "message": msg}


# ═══════════════════════════════════════════════════════════════════════════════
# FEE CATEGORIES (FEE TYPES) CRUD
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/fee-types", response_model=List[FeeTypeResponse])
def get_all_fee_types(
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Get all fee categories (active and inactive)."""
    statement = select(FeeType).order_by(FeeType.name.asc())
    fee_types = session.exec(statement).all()
    return [
        FeeTypeResponse(
            id=f.id,
            name=f.name,
            description=f.description,
            default_amount=f.default_amount,
            is_active=f.is_active,
        )
        for f in fee_types
    ]


@router.post("/fee-types", response_model=FeeTypeResponse, status_code=status.HTTP_201_CREATED)
def create_fee_type(
    payload: FeeTypeCreate,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Create a new fee category."""
    existing = session.exec(select(FeeType).where(FeeType.name == payload.name.strip())).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Fee category '{payload.name}' already exists.")

    fee_type = FeeType(
        name=payload.name.strip(),
        description=payload.description.strip() if payload.description else None,
        default_amount=max(0.0, float(payload.default_amount)),
        is_active=payload.is_active,
        created_at=datetime.now(),
    )
    session.add(fee_type)
    session.commit()
    session.refresh(fee_type)

    return FeeTypeResponse(
        id=fee_type.id,
        name=fee_type.name,
        description=fee_type.description,
        default_amount=fee_type.default_amount,
        is_active=fee_type.is_active,
    )


@router.put("/fee-types/{fee_type_id}", response_model=FeeTypeResponse)
def update_fee_type(
    fee_type_id: int,
    payload: FeeTypeUpdate,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Update an existing fee category."""
    fee_type = session.get(FeeType, fee_type_id)
    if not fee_type:
        raise HTTPException(status_code=404, detail="Fee category not found")

    if payload.name is not None and payload.name.strip() != fee_type.name:
        existing = session.exec(select(FeeType).where(FeeType.name == payload.name.strip())).first()
        if existing and existing.id != fee_type_id:
            raise HTTPException(status_code=400, detail=f"Fee category '{payload.name}' already exists.")
        fee_type.name = payload.name.strip()

    if payload.description is not None:
        fee_type.description = payload.description.strip() or None
    if payload.default_amount is not None:
        fee_type.default_amount = max(0.0, float(payload.default_amount))
    if payload.is_active is not None:
        fee_type.is_active = payload.is_active

    session.add(fee_type)
    session.commit()
    session.refresh(fee_type)

    return FeeTypeResponse(
        id=fee_type.id,
        name=fee_type.name,
        description=fee_type.description,
        default_amount=fee_type.default_amount,
        is_active=fee_type.is_active,
    )


@router.delete("/fee-types/{fee_type_id}", status_code=status.HTTP_200_OK)
def delete_fee_type(
    fee_type_id: int,
    session: Session = Depends(get_session),
    _: AdminUser = Depends(get_current_admin),
):
    """Delete a fee category."""
    fee_type = session.get(FeeType, fee_type_id)
    if not fee_type:
        raise HTTPException(status_code=404, detail="Fee category not found")

    session.delete(fee_type)
    session.commit()
    return {"success": True, "message": f"Fee category '{fee_type.name}' deleted successfully"}
