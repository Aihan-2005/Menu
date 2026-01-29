import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
        <h1 className="text-4xl font-bold text-cafe-brown mb-4">☕ Café Menu</h1>
        <p className="text-gray-600 mb-8">Scan the QR code on your table to view the menu</p>
        <div className="space-y-4">
          <Link
            href="/admin/login"
            className="block w-full bg-cafe-brown text-white py-3 px-6 rounded-lg hover:bg-opacity-90 transition-colors font-medium"
          >
            Admin Login
          </Link>
          <Link
            href="/menu?table=demo"
            className="block w-full border-2 border-cafe-brown text-cafe-brown py-3 px-6 rounded-lg hover:bg-amber-50 transition-colors font-medium"
          >
            View Demo Menu
          </Link>
        </div>
      </div>
    </main>
  )
}

