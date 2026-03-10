from sqlalchemy import create_engine, Column, String, Float, Integer, Boolean, Date, ForeignKey
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()

class Category(Base):
    __tablename__ = 'categories'

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, unique=True, nullable=False)
    
    normalized_merchants = relationship("NormalizedMerchant", back_populates="category")

class NormalizedMerchant(Base):
    __tablename__ = 'normalized_merchants'

    name = Column(String, primary_key=True)
    category_id = Column(Integer, ForeignKey('categories.id'), nullable=True)
    
    category = relationship("Category", back_populates="normalized_merchants")
    raw_merchants = relationship("MerchantMapping", back_populates="normalized_merchant")

class MerchantMapping(Base):
    __tablename__ = 'merchant_mappings'

    raw_merchant = Column(String, primary_key=True)
    normalized_merchant_name = Column(String, ForeignKey('normalized_merchants.name'), nullable=True)
    
    normalized_merchant = relationship("NormalizedMerchant", back_populates="raw_merchants")

class Transaction(Base):
    __tablename__ = 'transactions'

    id = Column(String, primary_key=True) # Hash of Date + Amount + Raw Merchant + Source Account
    transaction_date = Column(Date, nullable=False)
    raw_merchant = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    
    is_group_spend = Column(Boolean, default=False)
    split_people_count = Column(Integer, default=1)
    net_amount = Column(Float, nullable=False) # amount / split_people_count
    
    source_account = Column(String, nullable=False) # e.g. "HDFC_Bank", "SBI_Credit_Card"
    is_excluded = Column(Boolean, default=False) # True for CC bill payments (isCreditCardBill on frontend)
    is_cashback = Column(Boolean, default=False) # True for rewards/cashback
    
    # Optional relationships to link back to merchants
    # In a full design we might FK raw_merchant here to merchant_mappings.raw_merchant
