from datetime import datetime, timedelta
from sqlmodel import Session, select

from backend.auth import hash_password
from backend.database import engine, init_db
from backend.models import AdminUser, FeeType, Student, Transaction


def seed_data() -> None:
    init_db()

    with Session(engine) as session:
        # 1. Seed Admin User
        admin_stmt = select(AdminUser).where(AdminUser.username == "admin")
        existing_admin = session.exec(admin_stmt).first()
        if not existing_admin:
            admin = AdminUser(
                username="admin",
                hashed_password=hash_password("admin123"),
                full_name="Maria Santos (Teacher / Admin)",
                role="ADMIN",
                is_active=True,
            )
            session.add(admin)
            print("Seeded admin user: admin / admin123")

        # 2. Seed Fee Types
        fee_type_count = session.query(FeeType).count()
        if fee_type_count == 0:
            fee_types = [
                FeeType(name="PTA Fee", description="Parent-Teacher Association annual dues", default_amount=300.0),
                FeeType(name="SSLG Dues", description="Supreme Secondary Learner Government dues", default_amount=100.0),
                FeeType(name="Laboratory Fee", description="Science and Computer lab maintenance fee", default_amount=250.0),
                FeeType(name="Student Publication", description="School campus journalism & paper fee", default_amount=150.0),
                FeeType(name="ID Replacement", description="School ID card replacement/re-issue fee", default_amount=100.0),
                FeeType(name="Miscellaneous Dues", description="General school miscellaneous maintenance fee", default_amount=500.0),
            ]
            session.add_all(fee_types)
            print(f"Seeded {len(fee_types)} fee categories.")

        # 3. Seed Students
        student_count = session.query(Student).count()
        if student_count == 0:
            default_student_pw = hash_password("123456")
            students = [
                Student(
                    qr_code="STU-2026-0001",
                    lrn="123456789012",
                    first_name="Juan",
                    last_name="Dela Cruz",
                    grade="Grade 10",
                    section="Einstein",
                    photo_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop",
                    account_balance=750.0,
                    credits=0.0,
                    hashed_password=default_student_pw,
                ),
                Student(
                    qr_code="STU-2026-0002",
                    lrn="987654321098",
                    first_name="Maria",
                    last_name="Clara",
                    grade="Grade 11",
                    section="Newton",
                    photo_url="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&h=300&fit=crop",
                    account_balance=250.0,
                    credits=50.0,
                    hashed_password=default_student_pw,
                ),
                Student(
                    qr_code="STU-2026-0003",
                    lrn="456789123045",
                    first_name="Andres",
                    last_name="Bonifacio",
                    grade="Grade 9",
                    section="Rizal",
                    photo_url="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&h=300&fit=crop",
                    account_balance=0.0,
                    credits=100.0,
                    hashed_password=default_student_pw,
                ),
                Student(
                    qr_code="STU-2026-0004",
                    lrn="321654987012",
                    first_name="Jose",
                    last_name="Rizal",
                    grade="Grade 12",
                    section="STEM-A",
                    photo_url="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop",
                    account_balance=1200.0,
                    credits=0.0,
                    hashed_password=default_student_pw,
                ),
                Student(
                    qr_code="STU-2026-0005",
                    lrn="789123456078",
                    first_name="Apolinario",
                    last_name="Mabini",
                    grade="Grade 8",
                    section="Bonifacio",
                    photo_url="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=300&fit=crop",
                    account_balance=400.0,
                    credits=0.0,
                    hashed_password=default_student_pw,
                ),
            ]
            session.add_all(students)
            session.commit()
            print(f"Seeded {len(students)} sample students.")

        # 4. Seed Historical Transactions
        tx_count = session.query(Transaction).count()
        if tx_count == 0:
            st1 = session.exec(select(Student).where(Student.qr_code == "STU-2026-0001")).first()
            st2 = session.exec(select(Student).where(Student.qr_code == "STU-2026-0002")).first()
            st3 = session.exec(select(Student).where(Student.qr_code == "STU-2026-0003")).first()

            now = datetime.now()
            today_date_str = now.strftime("%Y%m%d")

            sample_txs = [
                Transaction(
                    receipt_number=f"OR-{today_date_str}-1001",
                    student_id=st1.id,
                    fee_name="PTA Fee",
                    amount_paid=500.0,
                    amount_applied=500.0,
                    excess_to_credits=0.0,
                    previous_balance=1250.0,
                    new_balance=750.0,
                    previous_credits=0.0,
                    new_credits=0.0,
                    payment_type="INSTALLMENT",
                    payment_status="SUCCESS",
                    installment_number=1,
                    is_fully_paid=False,
                    created_at=now - timedelta(hours=2),
                ),
                Transaction(
                    receipt_number=f"OR-{today_date_str}-1002",
                    student_id=st2.id,
                    fee_name="Laboratory Fee",
                    amount_paid=500.0,
                    amount_applied=250.0,
                    excess_to_credits=250.0,
                    previous_balance=250.0,
                    new_balance=0.0,
                    previous_credits=0.0,
                    new_credits=250.0,
                    payment_type="FULL_PAYMENT",
                    payment_status="SUCCESS",
                    installment_number=1,
                    is_fully_paid=True,
                    created_at=now - timedelta(hours=1),
                ),
                Transaction(
                    receipt_number=f"OR-{today_date_str}-1003",
                    student_id=st3.id,
                    fee_name="SSLG Dues",
                    amount_paid=300.0,
                    amount_applied=300.0,
                    excess_to_credits=0.0,
                    previous_balance=300.0,
                    new_balance=0.0,
                    previous_credits=0.0,
                    new_credits=0.0,
                    payment_type="FULL_PAYMENT",
                    payment_status="SUCCESS",
                    installment_number=1,
                    is_fully_paid=True,
                    created_at=now - timedelta(minutes=30),
                ),
            ]
            session.add_all(sample_txs)
            session.commit()
            print(f"Seeded {len(sample_txs)} sample transactions.")

        session.commit()


if __name__ == "__main__":
    seed_data()
