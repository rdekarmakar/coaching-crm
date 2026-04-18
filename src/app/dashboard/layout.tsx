import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Sidebar from '@/components/dashboard/Sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Get institute info
  const { data: institute } = await supabase
    .from('institutes')
    .select('id, name, is_onboarded')
    .eq('owner_id', user.id)
    .single()

  // If no institute or not onboarded, redirect to onboarding
  if (!institute || !institute.is_onboarded) {
    redirect('/onboarding')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar instituteName={institute.name} />
      <div className="lg:pl-64">
        <main className="py-6 px-4 sm:px-6 lg:px-8 pt-20 lg:pt-6">
          {children}
        </main>
      </div>
    </div>
  )
}
