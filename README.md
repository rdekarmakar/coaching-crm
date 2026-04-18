# Coaching CRM

A comprehensive Customer Relationship Management system designed specifically for coaching institutes, schools, colleges, and training centers. Built with Next.js, React, TypeScript, and Supabase.

## Features

- **Student Management**: Keep track of all students, their contact details, enrollment status, and batch assignments
- **Batch Management**: Create and manage batches for different courses or classes with timing, subject, and fee details
- **Attendance Tracking**: Mark daily attendance for each batch and generate attendance reports
- **Fee Management**: Track fee payments, send reminders, manage pending dues, and integrate with Razorpay for online payments
- **Reports & Analytics**: Generate comprehensive reports to track institute performance
- **WhatsApp Integration**: Send automated notifications via WhatsApp Cloud API
- **Multi-Institute Support**: Support for coaching centers, schools, colleges, and training institutes
- **Secure Authentication**: Built with Supabase Auth for secure user authentication
- **Row Level Security**: Database-level security policies to protect data

## Tech Stack

- **Framework**: [Next.js 16.2](https://nextjs.org/) with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Database**: [Supabase](https://supabase.com/) (PostgreSQL)
- **Authentication**: Supabase Auth
- **Payment Gateway**: [Razorpay](https://razorpay.com/)
- **Notifications**: WhatsApp Cloud API
- **Icons**: [Lucide React](https://lucide.dev/)

## Getting Started

### Prerequisites

- Node.js 20.x or higher
- npm or yarn package manager
- A Supabase account
- A Razorpay account (for payment integration)
- Meta Developer account (for WhatsApp integration)

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd coaching-crm
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:

Create a `.env.local` file in the root directory with the following variables:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Razorpay Configuration
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
NEXT_PUBLIC_RAZORPAY_KEY_ID=your_razorpay_key_id

# WhatsApp Cloud API Configuration
WHATSAPP_PHONE_NUMBER_ID=your_whatsapp_phone_number_id
WHATSAPP_ACCESS_TOKEN=your_whatsapp_access_token
```

4. Set up the database:

- Go to your Supabase project SQL Editor
- Run the SQL script from `supabase/schema.sql`
- This will create all necessary tables, indexes, triggers, and security policies

5. Run the development server:

```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Running the Application

### Start the Development Server

```bash
npm run dev
```

This starts the app in development mode with hot-reload at [http://localhost:3000](http://localhost:3000).

### Stop the Application

Press `Ctrl + C` in the terminal where the server is running.

### Start in Production Mode

```bash
npm run build
npm start
```

This builds the optimized production version and starts the server at [http://localhost:3000](http://localhost:3000).

## Project Structure

```
coaching-crm/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── dashboard/          # Dashboard and main features
│   │   │   ├── students/       # Student management
│   │   │   ├── batches/        # Batch management
│   │   │   ├── attendance/     # Attendance tracking
│   │   │   ├── fees/           # Fee management
│   │   │   ├── reports/        # Reports and analytics
│   │   │   └── settings/       # Settings page
│   │   ├── login/              # Login page
│   │   ├── signup/             # Signup page
│   │   ├── onboarding/         # Institute onboarding
│   │   └── page.tsx            # Landing page
│   └── components/             # React components
│       └── dashboard/          # Dashboard-specific components
├── supabase/
│   └── schema.sql              # Database schema
├── public/                     # Static files
└── package.json
```

## Database Schema

The application uses the following main tables:

- **institutes**: Store institute information and settings
- **batches**: Course/class batches with timing and fee details
- **students**: Student records with contact and enrollment information
- **fees**: Fee records with payment tracking
- **attendance**: Daily attendance records

All tables are protected with Row Level Security (RLS) policies to ensure data isolation between institutes.

## Available Scripts

- `npm run dev` - Start the development server
- `npm run build` - Build the production application
- `npm start` - Start the production server
- `npm run lint` - Run ESLint for code quality checks

## Features in Detail

### Student Management
- Add, edit, and delete student records
- Track student contact information and parent details
- Assign students to batches
- Monitor enrollment status (active, inactive, graduated, dropped)

### Batch Management
- Create batches for different subjects/courses
- Set batch timings, capacity, and fee amounts
- Manage batch start and end dates
- Track active/inactive batches

### Attendance Tracking
- Mark daily attendance by batch
- Record attendance status (present, absent, late, excused)
- Add notes for specific attendance records
- View attendance history and generate reports

### Fee Management
- Track fee payments and dues
- Integration with Razorpay for online payment collection
- Monitor payment status (pending, paid, overdue, partial)
- Record payment methods and transaction IDs
- Automatic overdue tracking

### Reports
- Student attendance reports
- Fee collection reports
- Batch-wise analytics
- Pending dues tracking

## Security

- Authentication powered by Supabase Auth
- Row Level Security (RLS) policies on all database tables
- Secure API routes for payment processing
- Environment variables for sensitive credentials

## Deployment

### Deploy to Vercel

1. Push your code to a Git repository
2. Import the project to [Vercel](https://vercel.com)
3. Add environment variables in Vercel project settings
4. Deploy

### Other Platforms

The application can be deployed to any platform that supports Next.js applications.

## Configuration

### Supabase Setup

1. Create a new Supabase project
2. Run the schema from `supabase/schema.sql` in the SQL Editor
3. Enable email authentication in the Authentication settings
4. Copy the project URL and anon key to your `.env.local`

### Razorpay Setup

1. Create a Razorpay account
2. Generate API keys from the dashboard
3. Add keys to `.env.local`
4. Configure webhook endpoints for payment notifications

### WhatsApp API Setup

1. Create a Meta Developer account
2. Set up WhatsApp Business API
3. Get Phone Number ID and Access Token
4. Add credentials to `.env.local`

## Support

For issues, questions, or contributions, please open an issue in the repository.

## License

This project is private and proprietary.
