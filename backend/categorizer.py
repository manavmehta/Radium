from sqlalchemy.orm import Session
from models import NormalizedMerchant, MerchantMapping, Category

class Categorizer:
    """Handles mapping Raw Merchants -> Normalized Merchant -> Category."""
    
    def __init__(self, session: Session):
        self.session = session
        
    def categorize_merchant(self, raw_merchant: str) -> dict:
        """
        Attempts to find a mapped category for a raw string.
        If unknown, creates default entries marked as 'others'.
        Returns a dict: {'normalized_merchant': str, 'category_id': int}
        """
        
        # 1. Check if raw merchant is already mapped
        mapping = self.session.query(MerchantMapping).filter_by(raw_merchant=raw_merchant).first()
        
        if mapping:
            normalized = self.session.query(NormalizedMerchant).filter_by(name=mapping.normalized_merchant_name).first()
            if normalized:
                return {
                    "normalized_merchant": normalized.name,
                    "category_id": normalized.category_id
                }

        # 2. Unknown merchant: Create default fallback mappings
        # Find ID for "others" category
        others_cat = self.session.query(Category).filter(Category.name.ilike('others')).first()
        others_id = others_cat.id if others_cat else None
        
        # We will use the raw string itself as the new Normalized Merchant name initially.
        new_normalized_name = raw_merchant[:20] # truncate safely
        
        # Ensure NormalizedMerchant exists
        normalized = self.session.query(NormalizedMerchant).filter_by(name=new_normalized_name).first()
        if not normalized:
            normalized = NormalizedMerchant(name=new_normalized_name, category_id=others_id)
            self.session.add(normalized)
        
        # Create Mapping Link
        new_mapping = MerchantMapping(
            raw_merchant=raw_merchant,
            normalized_merchant_name=new_normalized_name
        )
        self.session.add(new_mapping)
        self.session.commit()
        
        return {
            "normalized_merchant": new_normalized_name,
            "category_id": others_id
        }

    def link_merchants(self, raw_merchants: list[str], target_normalized_merchant: str, new_category_id: int = None):
        """
        Groups multiple raw merchant strings under one normalized merchant.
        Optionally updates the normalized merchant's category.
        """
        # Ensure target normalized merchant exists
        normalized = self.session.query(NormalizedMerchant).filter_by(name=target_normalized_merchant).first()
        if not normalized:
            normalized = NormalizedMerchant(name=target_normalized_merchant, category_id=new_category_id)
            self.session.add(normalized)
        elif new_category_id is not None:
             normalized.category_id = new_category_id
            
        for raw in raw_merchants:
            mapping = self.session.query(MerchantMapping).filter_by(raw_merchant=raw).first()
            if mapping:
                mapping.normalized_merchant_name = target_normalized_merchant
            else:
                self.session.add(MerchantMapping(
                    raw_merchant=raw, 
                    normalized_merchant_name=target_normalized_merchant
                ))
        
        self.session.commit()

    def update_transaction_category(self, transaction_id: str, new_category_id: int):
        """
        Updates the category for a transaction's normalized merchant, 
        thereby updating all transactions belonging to that merchant group.
        """
        from models import Transaction
        tx = self.session.query(Transaction).filter_by(id=transaction_id).first()
        if not tx:
            raise ValueError(f"Transaction {transaction_id} not found")

        mapping = self.session.query(MerchantMapping).filter_by(raw_merchant=tx.raw_merchant).first()
        if not mapping:
             # If no mapping exists (unlikely given ingest logic), create one
             self.categorize_merchant(tx.raw_merchant)
             mapping = self.session.query(MerchantMapping).filter_by(raw_merchant=tx.raw_merchant).first()

        normalized = self.session.query(NormalizedMerchant).filter_by(name=mapping.normalized_merchant_name).first()
        if normalized:
            normalized.category_id = new_category_id
            self.session.commit()
            return True
        return False
