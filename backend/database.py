import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from models import Base, Category

DATABASE_URL = "sqlite:///finance.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def init_db():
    Base.metadata.create_all(bind=engine)
    
    # Pre-seed categories
    session = SessionLocal()
    existing = session.query(Category).count()
    if existing == 0:
        categories = [
            "Grocery", "Utilities", "Personal Care", "Medical/health", 
            "food ordering", "alcohol and dining", "entertainment", 
            "subscriptions", "fitness", "ecom", "transport", 
            "investments", "travel", "cash withdrawals", "others"
        ]
        
        for cat in categories:
            session.add(Category(name=cat))
            
        session.commit()
    
    session.close()

if __name__ == "__main__":
    print("Initializing Database...")
    init_db()
    print("Database Initialized Successfully.")
