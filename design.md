# Project Radium - Design Specification & Context

Radium is a personal finance analysis tool designed for powerful ingestion, automated categorization, and high-quality visualizations.

## Core Philosophical Principles
- **Aesthetic Excellence**: The UI should feel premium, dark-mode first (but responsive), with vibrant colors for charts. Use HSL-tailored colors, glassmorphism, and smooth micro-animations.
- **Data-First**: Large, clear typography (Inter/Outfit) and high-density information display without feeling cluttered.
- **Micro-Interactions**: Hover states on charts, spring animations on page transitions, and subtle borders.

## Backend Architecture
- **API**: FastAPI (Python 3.12+)
- **Database**: SQLite with SQLAlchemy ORM.
- **Categorization Engine**: A multi-step logic that maps `Raw Merchant` strings to `Normalized Merchants` and then to `Categories`.
- **Parsers**: Custom PDF parsers for:
  - HDFC (Regalia)
  - SBI Card
  - Kotak Bank & Account
  - Kiwi (Yes Bank)
  - OneCard
  - Fi Money (Federal Bank)

## Frontend Features
- **Overview Dashboard**: High-level summary of month-on-month spend and current category distribution.
- **Category Trends**: Detailed Recharts LineChart showing spending growth/contraction per category.
- **Card Trends**: Comparative analysis of which cards are being used most over time.
- **Review & Categorize**: A power-user table for:
  - Bulk linking raw merchants to normalized names.
  - Quick category overrides via inline dropdowns.
  - Sorting by Date, Merchant, Account, Category, and Amount.
  - Excluding transactions (e.g., CC bill payments) to prevent double counting.

## Visual Design Language
- **Colors**: Deep slates/navis for backgrounds, Electric Blue (`#4F46E5`) for primary actions, Emerald (`#10B981`) for positive trends, Rose (`#EF4444`) for alerts.
- **Components**: Rounded corners (`2xl`), subtle shadows, and `lucide-react` icons.
- **Charts**: Recharts with custom tooltips, thick lines (`strokeWidth: 3`), and active dot animations.

## Future UI Mockup Focus
- Enhance the sidebar with more interactive states.
- Re-design the Review Table into a card-based layout for mobile or a high-performance grid for desktop.
- Add "Smart Suggestions" for categorization based on historical data.
- Global search functionality for finding specific transactions across all cards.
