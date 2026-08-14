from datetime import datetime
from typing import Optional
from sqlmodel import Field, SQLModel


class Student(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    qr_code: str = Field(index=True, unique=True)
    lrn: str = Field(index=True, unique=True)
    first_name: str
    last_name: str
    grade: str
    section: str
    photo_url: Optional[str] = Field(default=None)
    account_balance: float = Field(default=0.0)
    credits: float = Field(default=0.0)
    hashed_password: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.now)
    updated_at: datetime = Field(default_factory=datetime.now)

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"


class FeeType(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    description: Optional[str] = Field(default=None)
    default_amount: float = Field(default=0.0)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.now)


class Transaction(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    receipt_number: str = Field(index=True, unique=True)
    student_id: int = Field(foreign_key="student.id", index=True)
    fee_type_id: Optional[int] = Field(default=None, foreign_key="feetype.id")
    fee_name: str = Field(default="General Dues")
    amount_paid: float
    amount_applied: float
    excess_to_credits: float = Field(default=0.0)
    previous_balance: float
    new_balance: float
    previous_credits: float = Field(default=0.0)
    new_credits: float = Field(default=0.0)
    payment_type: str = Field(default="FULL_PAYMENT")  # FULL_PAYMENT, INSTALLMENT
    payment_status: str = Field(default="SUCCESS")  # SUCCESS, REJECTED_BILL, CANCELLED
    installment_number: int = Field(default=1)
    is_fully_paid: bool = Field(default=False)
    created_at: datetime = Field(default_factory=datetime.now)


class AdminUser(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(index=True, unique=True)
    hashed_password: str
    full_name: str
    role: str = Field(default="ADMIN")
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.now)


class SystemSetting(SQLModel, table=True):
    key: str = Field(primary_key=True)
    value: str
