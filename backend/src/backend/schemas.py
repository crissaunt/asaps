from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class QRScanRequest(BaseModel):
    qr_code: str = Field(..., description="QR code text from student ID")


class StudentResponse(BaseModel):
    id: int
    qr_code: str
    lrn: str
    first_name: str
    last_name: str
    full_name: str
    grade: str
    section: str
    photo_url: Optional[str] = None
    account_balance: float
    credits: float


class StudentCreate(BaseModel):
    first_name: str
    last_name: str
    lrn: str
    qr_code: Optional[str] = None
    grade: str
    section: str
    account_balance: float = 0.0
    credits: float = 0.0
    photo_url: Optional[str] = None
    initial_pin: Optional[str] = None


class StudentUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    lrn: Optional[str] = None
    qr_code: Optional[str] = None
    grade: Optional[str] = None
    section: Optional[str] = None
    account_balance: Optional[float] = None
    credits: Optional[float] = None
    photo_url: Optional[str] = None


class StudentResetPin(BaseModel):
    new_pin: Optional[str] = None  # None to clear password so they set up on next scan


class FeeTypeResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    default_amount: float
    is_active: bool


class FeeTypeCreate(BaseModel):
    name: str
    description: Optional[str] = None
    default_amount: float = 0.0
    is_active: bool = True


class FeeTypeUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    default_amount: Optional[float] = None
    is_active: Optional[bool] = None


class ManualTransactionCreate(BaseModel):
    student_id: int
    fee_type_id: Optional[int] = None
    fee_name: Optional[str] = None
    amount_paid: float = Field(..., gt=0)
    payment_type: str = "FULL_PAYMENT"  # FULL_PAYMENT, INSTALLMENT, MANUAL_ADJUSTMENT
    notes: Optional[str] = None


class BillValidationRequest(BaseModel):
    bill_amount: float = Field(..., description="Philippine Peso bill amount e.g. 20, 50, 100, 200, 500, 1000")
    is_genuine: bool = Field(default=True, description="Bill acceptor optical/magnetic authenticity check")


class BillValidationResponse(BaseModel):
    accepted: bool
    bill_amount: float
    message: str


class PaymentRequest(BaseModel):
    student_id: int
    amount_paid: float = Field(..., gt=0, description="Amount entered/inserted by student")
    fee_type_id: Optional[int] = Field(default=None, description="Selected fee type ID if applicable")


class PaymentResponse(BaseModel):
    id: int
    receipt_number: str
    student_id: int
    student_name: str
    grade_section: str
    lrn: str
    fee_name: str
    amount_paid: float
    amount_applied: float
    excess_to_credits: float
    previous_balance: float
    new_balance: float
    previous_credits: float
    new_credits: float
    payment_type: str
    payment_status: str
    installment_number: int
    is_fully_paid: bool
    created_at: datetime


class AdminLoginRequest(BaseModel):
    username: str
    password: str


class AdminLoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    admin_name: str
    username: str


class DashboardSummary(BaseModel):
    todays_collection: float
    todays_transactions: int
    total_students: int
    unpaid_balance: float
    recent_transactions: list[PaymentResponse]


class CollectionReportResponse(BaseModel):
    report_date: str
    total_transactions: int
    total_collection: float
    transactions: list[PaymentResponse]
