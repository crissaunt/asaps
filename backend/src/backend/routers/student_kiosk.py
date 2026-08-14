from datetime import datetime
import random
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select, func

from backend.database import get_session
from backend.models import Student, FeeType, Transaction
from backend.schemas import (
    QRScanRequest,
    StudentResponse,
    FeeTypeResponse,
    BillValidationRequest,
    BillValidationResponse,
    PaymentRequest,
    PaymentResponse,
)

router = APIRouter(prefix="/api/kiosk", tags=["Student Kiosk"])


@router.get("/fee-types", response_model=List[FeeTypeResponse])
def get_fee_types(session: Session = Depends(get_session)):
    """Fetch active fee categories available for payment."""
    statement = select(FeeType).where(FeeType.is_active == True)
    fee_types = session.exec(statement).all()
    return [
        FeeTypeResponse(
            id=ft.id,
            name=ft.name,
            description=ft.description,
            default_amount=ft.default_amount,
            is_active=ft.is_active,
        )
        for ft in fee_types
    ]


@router.post("/scan", response_model=StudentResponse)
def scan_student_id(request: QRScanRequest, session: Session = Depends(get_session)):
    """Scan student ID QR Code and retrieve student account details."""
    query = request.qr_code.strip()
    
    # Search by QR code or LRN fallback
    statement = select(Student).where(
        (Student.qr_code == query) | (Student.lrn == query)
    )
    student = session.exec(statement).first()

    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student ID or QR Code not found in database. Please try scanning again.",
        )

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


@router.post("/validate-bill", response_model=BillValidationResponse)
def validate_bill(request: BillValidationRequest):
    """Simulate hardware Bill Acceptor validation check."""
    valid_denominations = [20, 50, 100, 200, 500, 1000]
    
    if request.bill_amount not in valid_denominations:
        return BillValidationResponse(
            accepted=False,
            bill_amount=request.bill_amount,
            message="Invalid denomination. Please insert valid Philippine Peso bills (PHP 20, 50, 100, 200, 500, 1000).",
        )

    if not request.is_genuine:
        return BillValidationResponse(
            accepted=False,
            bill_amount=request.bill_amount,
            message="Not Genuine – Please Retry",
        )

    return BillValidationResponse(
        accepted=True,
        bill_amount=request.bill_amount,
        message=f"PHP {request.bill_amount:,.2f} Genuine Bill Accepted",
    )


@router.post("/pay", response_model=PaymentResponse)
def process_payment(request: PaymentRequest, session: Session = Depends(get_session)):
    """Process cash payment, deduct account balance, apply excess to credits, and generate printable official receipt."""
    student = session.get(Student, request.student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    fee_name = "General Dues"
    if request.fee_type_id:
        fee_type = session.get(FeeType, request.fee_type_id)
        if fee_type:
            fee_name = fee_type.name

    prev_balance = student.account_balance
    prev_credits = student.credits
    amount_paid = request.amount_paid

    if amount_paid <= prev_balance:
        amount_applied = amount_paid
        excess_to_credits = 0.0
        new_balance = prev_balance - amount_paid
        new_credits = prev_credits
        payment_type = "INSTALLMENT" if new_balance > 0 else "FULL_PAYMENT"
    else:
        amount_applied = prev_balance
        excess_to_credits = amount_paid - prev_balance
        new_balance = 0.0
        new_credits = prev_credits + excess_to_credits
        payment_type = "FULL_PAYMENT"

    # Count previous transactions to derive installment number
    tx_count_stmt = select(func.count(Transaction.id)).where(Transaction.student_id == student.id)
    previous_tx_count = session.exec(tx_count_stmt).one()
    installment_number = previous_tx_count + 1

    # Generate receipt number
    date_str = datetime.now().strftime("%Y%m%d")
    random_suffix = random.randint(1000, 9999)
    receipt_number = f"OR-{date_str}-{random_suffix}"

    # Create transaction
    tx = Transaction(
        receipt_number=receipt_number,
        student_id=student.id,
        fee_type_id=request.fee_type_id,
        fee_name=fee_name,
        amount_paid=amount_paid,
        amount_applied=amount_applied,
        excess_to_credits=excess_to_credits,
        previous_balance=prev_balance,
        new_balance=new_balance,
        previous_credits=prev_credits,
        new_credits=new_credits,
        payment_type=payment_type,
        payment_status="SUCCESS",
        installment_number=installment_number,
        is_fully_paid=(new_balance == 0),
        created_at=datetime.now(),
    )
    session.add(tx)

    # Update student state
    student.account_balance = new_balance
    student.credits = new_credits
    student.updated_at = datetime.now()
    session.add(student)

    session.commit()
    session.refresh(tx)

    return PaymentResponse(
        id=tx.id,
        receipt_number=tx.receipt_number,
        student_id=student.id,
        student_name=student.full_name,
        grade_section=f"{student.grade} - {student.section}",
        lrn=student.lrn,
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
