from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from typing import List

from database import SessionLocal
from models import Transaction, Category, NormalizedMerchant, MerchantMapping

app = FastAPI(title="Personal Finance Analyzer API")

# Setup CORS for local frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- Schemas ---

class CategoryOut(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True

class MerchantMappingUpdate(BaseModel):
    raw_merchants: List[str]
    normalized_merchant_name: str
    category_id: int

class TransactionOut(BaseModel):
    id: str
    transaction_date: str
    raw_merchant: str
    amount: float
    net_amount: float
    source_account: str
    is_excluded: bool
    category_name: str

# --- Endpoints ---

@app.get("/api/categories", response_model=List[CategoryOut])
def get_categories(db: Session = Depends(get_db)):
    return db.query(Category).all()

@app.get("/api/dashboard/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    """Returns total spends categorized, excluding CC bills (is_excluded=True) and 'investments' category."""
    # Find Investments category ID to exclude it
    investments_cat = db.query(Category).filter(Category.name.ilike('investments')).first()
    invest_id = investments_cat.id if investments_cat else -1

    # Join Transactions -> MerchantMapping -> NormalizedMerchant -> Category
    results = db.query(
        Category.name, 
        func.sum(Transaction.net_amount).label('total')
    ).select_from(Transaction)\
     .outerjoin(MerchantMapping, Transaction.raw_merchant == MerchantMapping.raw_merchant)\
     .outerjoin(NormalizedMerchant, MerchantMapping.normalized_merchant_name == NormalizedMerchant.name)\
     .outerjoin(Category, NormalizedMerchant.category_id == Category.id)\
     .filter(Transaction.is_excluded == False)\
     .filter(Category.id != invest_id)\
     .group_by(Category.name).all()
     
    return [{"category": r[0] or "Uncategorized", "total": round(r[1] or 0, 2)} for r in results]

@app.get("/api/transactions/review")
def get_transactions_review(db: Session = Depends(get_db)):
    """Returns raw transactions along with their current resolved category for review."""
    
    # Needs a join to resolve categories/merchants for displaying current state
    query = db.query(
        Transaction,
        Category.name.label('category_name'),
        NormalizedMerchant.name.label('normalized_merchant')
    ).outerjoin(MerchantMapping, Transaction.raw_merchant == MerchantMapping.raw_merchant)\
     .outerjoin(NormalizedMerchant, MerchantMapping.normalized_merchant_name == NormalizedMerchant.name)\
     .outerjoin(Category, NormalizedMerchant.category_id == Category.id)\
     .order_by(Transaction.transaction_date.desc()).all()
     
    data = []
    for tx, cat, norm in query:
        data.append({
            "id": tx.id,
            "transaction_date": str(tx.transaction_date),
            "raw_merchant": tx.raw_merchant,
            "normalized_merchant": norm,
            "amount": tx.amount,
            "net_amount": tx.net_amount,
            "source_account": tx.source_account,
            "is_excluded": tx.is_excluded,
            "is_cashback": tx.is_cashback,
            "category_name": cat or "Uncategorized"
        })
    return data

@app.post("/api/merchants/link")
def link_merchant(payload: MerchantMappingUpdate, db: Session = Depends(get_db)):
    """Update mappings for a group of raw merchants."""
    from categorizer import Categorizer
    cat = Categorizer(db)
    try:
        cat.link_merchants(
            raw_merchants=payload.raw_merchants,
            target_normalized_merchant=payload.normalized_merchant_name,
            new_category_id=payload.category_id
        )
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/transactions/{tx_id}/exclude")
def toggle_exclude(tx_id: str, is_excluded: bool, db: Session = Depends(get_db)):
    """Toggle isCreditCardBill/excluded status."""
    tx = db.query(Transaction).filter(Transaction.id == tx_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
        
    tx.is_excluded = is_excluded
    db.commit()
    return {"status": "success"}

@app.put("/api/transactions/{tx_id}/category")
def update_transaction_category(tx_id: str, category_id: int, db: Session = Depends(get_db)):
    """Update category for the whole merchant group associated with this transaction."""
    from categorizer import Categorizer
    cat = Categorizer(db)
    try:
        success = cat.update_transaction_category(tx_id, category_id)
        if not success:
            raise HTTPException(status_code=404, detail="Merchant mapping not found")
        return {"status": "success"}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/dashboard/trends")
def get_dashboard_trends(db: Session = Depends(get_db)):
    """Returns monthly spending aggregated by category."""
    investments_cat = db.query(Category).filter(Category.name.ilike('investments')).first()
    invest_id = investments_cat.id if investments_cat else -1

    # SQLite string formatting for month: strftime('%Y-%m', date)
    results = db.query(
        func.strftime('%Y-%m', Transaction.transaction_date).label('month'),
        Category.name,
        func.sum(Transaction.net_amount).label('total')
    ).select_from(Transaction)\
     .outerjoin(MerchantMapping, Transaction.raw_merchant == MerchantMapping.raw_merchant)\
     .outerjoin(NormalizedMerchant, MerchantMapping.normalized_merchant_name == NormalizedMerchant.name)\
     .outerjoin(Category, NormalizedMerchant.category_id == Category.id)\
     .filter(Transaction.is_excluded == False)\
     .filter(Category.id != invest_id)\
     .group_by('month', Category.name)\
     .order_by('month').all()

    # Transform into structure friendly for Recharts LineChart
    # Expected: [{ month: "2026-03", "Grocery": 500, "Transport": 200, ... }, ...]
    trends = {}
    for month, cat, total in results:
        if not month:
            continue
        if month not in trends:
            trends[month] = {"month": month}
        
        category_key = cat or "Uncategorized"
        trends[month][category_key] = round(total or 0, 2)
        
    return list(trends.values())


@app.get("/api/dashboard/card-trends")
def get_card_trends(db: Session = Depends(get_db)):
    """Returns monthly spending aggregated by source account (card)."""
    # SQLite string formatting for month: strftime('%Y-%m', date)
    results = db.query(
        func.strftime('%Y-%m', Transaction.transaction_date).label('month'),
        Transaction.source_account,
        func.sum(Transaction.net_amount).label('total')
    ).filter(Transaction.is_excluded == False)\
     .group_by('month', Transaction.source_account)\
     .order_by('month').all()

    trends = {}
    for month, account, total in results:
        if not month:
            continue
        if month not in trends:
            trends[month] = {"month": month}
        
        account_key = account or "Unknown Card"
        trends[month][account_key] = round(total or 0, 2)
        
    return list(trends.values())

