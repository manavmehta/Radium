# Radium - Personal Finance Analyzer

Radium is a comprehensive personal finance tool designed to ingest, categorize, and visualize your bank and credit card transactions. 

## Project Structure

- `backend/`: FastAPI-powered API and ingestion engine.
- `frontend/`: React + Vite dashboard for visualizing spend trends.
- `statements/`: (Optional/User provided) Directory for bank statements to be ingested.

## Prerequisites

- **Python**: 3.12 or higher
- **Node.js**: 18.x or higher
- **npm**: (comes with Node.js)

---

## Backend Setup & Run

The backend manages the SQLite database, transaction parsing, and provides the API for the frontend.

### 1. Setup Environment
Navigate to the backend directory and activate the virtual environment:
```bash
cd backend
source venv/bin/activate
# Install requirements if needed (assuming venv is pre-configured or use pip install -r requirements.txt if present)
```

### 2. Run the API Server
Start the FastAPI server using `uvicorn`:
```bash
uvicorn main:app --reload
```
The API will be available at `http://localhost:8000`.

### 3. Ingesting Transactions
To process your bank statements, run the ingestion script from the `backend/` directory. If your `statements/` directory is in the project root, you can use:
```bash
python ingest.py ../statements
```
*Note: The script also accepts absolute paths.*

---

## Frontend Setup & Run

The frontend provides the dashboard for reviewing and analyzing your finances.

### 1. Install Dependencies
Navigate to the frontend directory and install the necessary packages.
> [!IMPORTANT]
> If you see import errors (e.g., `react-router-dom`), run this again.
```bash
cd frontend
npm install
```

### 2. Run the Development Server
Start the Vite development server:
```bash
npm run dev
```
The application will typically be accessible at `http://localhost:5173`.

---

## Technical Details

- **Backend**: FastAPI, SQLAlchemy (SQLite), Pydantic.
- **Frontend**: React, Vite, TailwindCSS, Recharts.
- **Parsers**: Built-in support for HDFC Regalia, Kotak, Fi Money, SBI Card, Kiwi (Yes Bank), and OneCard.
- **Visualizations**: Monthly spending trends by Category and by Card/Account.
- **Categorization**: Rule-based categorization with manual override and merchant normalization.
