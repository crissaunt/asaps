from datetime import datetime
import random
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select, func

from backend.auth import create_access_token, hash_password, verify_password, SECRET_KEY, ALGORITHM
from backend.database import get_session
from backend.models import Student, FeeType, Transaction
import jwt

router = APIRouter(prefix="/api/student", tags=["Student Auth"])


# ── Helpers ──────────────────────────────────────────────────────────────────

def _get_student_from_token(token: str, session: Session) -> Student:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        student_id: int = payload.get("student_id")
        if student_id is None:
            raise ValueError("missing student_id")
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired student token",
        )
    student = session.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


def _generate_receipt_number() -> str:
    date_str = datetime.now().strftime("%Y%m%d")
    suffix = random.randint(1000, 9999)
    return f"OR-{date_str}-{suffix}"


# ── Auth Endpoints ────────────────────────────────────────────────────────────

@router.post("/scan")
def student_scan(body: dict, session: Session = Depends(get_session)):
    """Step 1: scan QR → returns whether student needs first-time setup or PIN entry."""
    qr_code = body.get("qr_code", "").strip()
    statement = select(Student).where(
        (Student.qr_code == qr_code) | (Student.lrn == qr_code)
    )
    student = session.exec(statement).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student QR Code not found.")

    return {
        "student_id": student.id,
        "full_name": student.full_name,
        "grade": student.grade,
        "section": student.section,
        "needs_setup": student.hashed_password is None,
    }


@router.post("/setup-password")
def setup_password(body: dict, session: Session = Depends(get_session)):
    """First-time password setup — only allowed when hashed_password is NULL."""
    student_id: int = body.get("student_id")
    new_password: str = body.get("password", "")

    if not student_id or not new_password:
        raise HTTPException(status_code=422, detail="student_id and password required")

    student = session.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    if student.hashed_password is not None:
        raise HTTPException(status_code=400, detail="Password already set. Use login instead.")

    if len(new_password) < 4:
        raise HTTPException(status_code=400, detail="Password must be at least 4 digits")

    student.hashed_password = hash_password(new_password)
    student.updated_at = datetime.now()
    session.add(student)
    session.commit()

    token = create_access_token({"student_id": student.id, "role": "STUDENT"})
    return {"access_token": token, "token_type": "bearer"}


@router.post("/login")
def student_login(body: dict, session: Session = Depends(get_session)):
    """PIN login: verifies password, returns JWT."""
    student_id: int = body.get("student_id")
    password: str = body.get("password", "")

    if not student_id or not password:
        raise HTTPException(status_code=422, detail="student_id and password required")

    student = session.get(Student, student_id)
    if not student or not student.hashed_password:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not verify_password(password, student.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect PIN. Please try again.")

    token = create_access_token({"student_id": student.id, "role": "STUDENT"})
    return {"access_token": token, "token_type": "bearer"}


# ── Profile ───────────────────────────────────────────────────────────────────

@router.get("/me")
def get_student_me(token: str, session: Session = Depends(get_session)):
    student = _get_student_from_token(token, session)
    return {
        "id": student.id,
        "full_name": student.full_name,
        "first_name": student.first_name,
        "last_name": student.last_name,
        "lrn": student.lrn,
        "grade": student.grade,
        "section": student.section,
        "photo_url": student.photo_url,
        "account_balance": student.account_balance,
        "credits": student.credits,
    }


# ── Fees (Transaction view) ───────────────────────────────────────────────────

@router.get("/fees")
def get_student_fees(token: str, session: Session = Depends(get_session)):
    """Returns the student's outstanding fees and partial payments."""
    student = _get_student_from_token(token, session)

    fee_types = session.exec(select(FeeType).where(FeeType.is_active == True)).all()

    # Sum all payments per fee_type
    paid_map: dict[int, float] = {}
    txs = session.exec(
        select(Transaction).where(
            Transaction.student_id == student.id,
            Transaction.payment_status == "SUCCESS",
        )
    ).all()
    for tx in txs:
        if tx.fee_type_id:
            paid_map[tx.fee_type_id] = paid_map.get(tx.fee_type_id, 0) + tx.amount_applied

    rows = []
    for ft in fee_types:
        paid = paid_map.get(ft.id, 0)
        remaining = max(ft.default_amount - paid, 0)
        rows.append({
            "fee_type_id": ft.id,
            "name": ft.name,
            "total_amount": ft.default_amount,
            "amount_paid": paid,
            "remaining": remaining,
            "status": "Paid" if remaining == 0 else ("Partial" if paid > 0 else "Not Paid"),
        })

    total_remaining = sum(r["remaining"] for r in rows)
    partial_payment = sum(r["amount_paid"] for r in rows)

    return {
        "fees": rows,
        "partial_payment": partial_payment,
        "total_remaining": total_remaining,
        "credits": student.credits,
        "account_balance": student.account_balance,
    }


# ── Pay with Credits (simulation) ────────────────────────────────────────────

@router.post("/pay-credits")
def pay_with_credits(body: dict, session: Session = Depends(get_session)):
    """Simulate payment using student credits."""
    token: str = body.get("token", "")
    fee_type_id: Optional[int] = body.get("fee_type_id")
    amount: float = body.get("amount", 0)

    student = _get_student_from_token(token, session)

    if amount <= 0:
        raise HTTPException(status_code=400, detail="Invalid amount")
    if student.credits < amount:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient credits. Available: ₱{student.credits:,.2f}",
        )

    fee_name = "General Dues"
    fee_remaining: Optional[float] = None

    if fee_type_id:
        ft = session.get(FeeType, fee_type_id)
        if ft:
            fee_name = ft.name
            from sqlmodel import func as sqlfunc
            existing_paid_result = session.exec(
                select(sqlfunc.sum(Transaction.amount_applied)).where(
                    Transaction.student_id == student.id,
                    Transaction.fee_type_id == fee_type_id,
                    Transaction.payment_status == "SUCCESS",
                )
            ).one()
            existing_paid = existing_paid_result or 0.0
            fee_remaining = max(ft.default_amount - existing_paid, 0)

    prev_credits = student.credits

    if fee_remaining is not None:
        amount_applied = min(amount, fee_remaining)
        prev_balance_tx = fee_remaining
        new_balance_tx = max(fee_remaining - amount_applied, 0)
        is_fully_paid = (new_balance_tx == 0)
    else:
        amount_applied = amount
        prev_balance_tx = student.account_balance
        new_balance_tx = max(student.account_balance - amount_applied, 0)
        is_fully_paid = (new_balance_tx == 0)

    new_credits = prev_credits - amount

    # Recalculate student's total outstanding balance across all fees
    all_fee_types = session.exec(select(FeeType).where(FeeType.is_active == True)).all()
    total_acc_balance = 0.0
    for aft in all_fee_types:
        paid_res = session.exec(
            select(sqlfunc.sum(Transaction.amount_applied)).where(
                Transaction.student_id == student.id,
                Transaction.fee_type_id == aft.id,
                Transaction.payment_status == "SUCCESS",
            )
        ).one() or 0.0
        if fee_type_id and aft.id == fee_type_id:
            paid_res += amount_applied
        total_acc_balance += max(aft.default_amount - paid_res, 0)

    tx = Transaction(
        receipt_number=_generate_receipt_number(),
        student_id=student.id,
        fee_type_id=fee_type_id,
        fee_name=fee_name,
        amount_paid=amount,
        amount_applied=amount_applied,
        excess_to_credits=0.0,
        previous_balance=prev_balance_tx,
        new_balance=new_balance_tx,
        previous_credits=prev_credits,
        new_credits=new_credits,
        payment_type="CREDIT_PAYMENT",
        payment_status="SUCCESS",
        installment_number=1,
        is_fully_paid=is_fully_paid,
        created_at=datetime.now(),
    )
    student.credits = new_credits
    student.account_balance = total_acc_balance
    student.updated_at = datetime.now()

    session.add(tx)
    session.add(student)
    session.commit()
    session.refresh(tx)

    return {
        "receipt_number": tx.receipt_number,
        "student_name": student.full_name,
        "grade_section": f"{student.grade} - {student.section}",
        "lrn": student.lrn,
        "fee_name": tx.fee_name,
        "amount_paid": tx.amount_paid,
        "amount_applied": tx.amount_applied,
        "excess_to_credits": tx.excess_to_credits,
        "previous_balance": tx.previous_balance,
        "new_balance": tx.new_balance,
        "previous_credits": tx.previous_credits,
        "new_credits": tx.new_credits,
        "payment_type": tx.payment_type,
        "is_fully_paid": tx.is_fully_paid,
        "created_at": tx.created_at.isoformat(),
    }


# ── Simulated Cash Payment ────────────────────────────────────────────────────

@router.post("/pay-cash-sim")
def pay_cash_simulation(body: dict, session: Session = Depends(get_session)):
    """Simulated hardware cash payment (no physical bill acceptor required)."""
    token: str = body.get("token", "")
    fee_type_id: Optional[int] = body.get("fee_type_id")
    amount: float = body.get("amount", 0)

    student = _get_student_from_token(token, session)

    if amount <= 0:
        raise HTTPException(status_code=400, detail="Invalid amount")

    fee_name = "General Dues"
    fee_remaining: Optional[float] = None

    if fee_type_id:
        ft = session.get(FeeType, fee_type_id)
        if ft:
            fee_name = ft.name
            # ── Calculate how much has already been paid for this specific fee ──
            from sqlmodel import func as sqlfunc
            existing_paid_result = session.exec(
                select(sqlfunc.sum(Transaction.amount_applied)).where(
                    Transaction.student_id == student.id,
                    Transaction.fee_type_id == fee_type_id,
                    Transaction.payment_status == "SUCCESS",
                )
            ).one()
            existing_paid = existing_paid_result or 0.0
            fee_remaining = max(ft.default_amount - existing_paid, 0)

    prev_credits = student.credits

    # ── Determine how much is applied to this fee and new remaining fee balance ──
    if fee_remaining is not None:
        amount_applied = min(amount, fee_remaining)
        excess = max(amount - fee_remaining, 0)
        prev_balance_tx = fee_remaining
        new_balance_tx = max(fee_remaining - amount_applied, 0)
        payment_type = "FULL_PAYMENT" if new_balance_tx == 0 else "INSTALLMENT"
        is_fully_paid = (new_balance_tx == 0)
    else:
        # Fallback (no fee_type_id)
        prev_balance_tx = student.account_balance
        if amount <= prev_balance_tx:
            amount_applied = amount
            excess = 0.0
            new_balance_tx = prev_balance_tx - amount
            payment_type = "INSTALLMENT" if new_balance_tx > 0 else "FULL_PAYMENT"
        else:
            amount_applied = prev_balance_tx
            excess = amount - prev_balance_tx
            new_balance_tx = 0.0
            payment_type = "FULL_PAYMENT"
        is_fully_paid = (new_balance_tx == 0)

    new_credits = prev_credits + excess

    # Recalculate student's total outstanding balance across all fees
    from sqlmodel import func as sqlfunc
    all_fee_types = session.exec(select(FeeType).where(FeeType.is_active == True)).all()
    total_acc_balance = 0.0
    for aft in all_fee_types:
        paid_res = session.exec(
            select(sqlfunc.sum(Transaction.amount_applied)).where(
                Transaction.student_id == student.id,
                Transaction.fee_type_id == aft.id,
                Transaction.payment_status == "SUCCESS",
            )
        ).one() or 0.0
        if fee_type_id and aft.id == fee_type_id:
            paid_res += amount_applied
        total_acc_balance += max(aft.default_amount - paid_res, 0)

    tx = Transaction(
        receipt_number=_generate_receipt_number(),
        student_id=student.id,
        fee_type_id=fee_type_id,
        fee_name=fee_name,
        amount_paid=amount,
        amount_applied=amount_applied,
        excess_to_credits=excess,
        previous_balance=prev_balance_tx,
        new_balance=new_balance_tx,
        previous_credits=prev_credits,
        new_credits=new_credits,
        payment_type=payment_type,
        payment_status="SUCCESS",
        installment_number=1,
        is_fully_paid=is_fully_paid,
        created_at=datetime.now(),
    )
    student.account_balance = total_acc_balance
    student.credits = new_credits
    student.updated_at = datetime.now()

    session.add(tx)
    session.add(student)
    session.commit()
    session.refresh(tx)

    return {
        "receipt_number": tx.receipt_number,
        "student_name": student.full_name,
        "grade_section": f"{student.grade} - {student.section}",
        "lrn": student.lrn,
        "fee_name": tx.fee_name,
        "amount_paid": tx.amount_paid,
        "amount_applied": tx.amount_applied,
        "excess_to_credits": tx.excess_to_credits,
        "previous_balance": tx.previous_balance,
        "new_balance": tx.new_balance,
        "previous_credits": tx.previous_credits,
        "new_credits": tx.new_credits,
        "payment_type": tx.payment_type,
        "is_fully_paid": tx.is_fully_paid,
        "created_at": tx.created_at.isoformat(),
    }


# ── History ───────────────────────────────────────────────────────────────────

@router.get("/history")
def get_student_history(token: str, session: Session = Depends(get_session)):
    student = _get_student_from_token(token, session)
    txs = session.exec(
        select(Transaction)
        .where(Transaction.student_id == student.id)
        .order_by(Transaction.created_at.desc())
    ).all()
    return [
        {
            "id": tx.id,
            "receipt_number": tx.receipt_number,
            "fee_name": tx.fee_name,
            "amount_paid": tx.amount_paid,
            "payment_type": tx.payment_type,
            "payment_status": tx.payment_status,
            "is_fully_paid": tx.is_fully_paid,
            "created_at": tx.created_at.isoformat(),
        }
        for tx in txs
    ]
