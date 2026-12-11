// Layout - Navbar
export const Navbar = () => (
  <nav className="bg-blue-600 text-white p-4">
    <div className="container mx-auto flex justify-between items-center">
      <h1 className="text-2xl font-bold">BDU Smart Store</h1>
      <ul className="flex gap-6">
        <li><a href="/">Home</a></li>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/profile">Profile</a></li>
      </ul>
    </div>
  </nav>
);

// Layout - Sidebar
export const Sidebar = () => (
  <aside className="w-64 bg-gray-100 p-4 min-h-screen">
    <ul className="space-y-2">
      <li><a href="/dashboard" className="block p-2 hover:bg-gray-200">Dashboard</a></li>
      <li><a href="/requests" className="block p-2 hover:bg-gray-200">Requests</a></li>
      <li><a href="/inventory" className="block p-2 hover:bg-gray-200">Inventory</a></li>
      <li><a href="/reports" className="block p-2 hover:bg-gray-200">Reports</a></li>
    </ul>
  </aside>
);

// Layout - Footer
export const Footer = () => (
  <footer className="bg-gray-800 text-white p-4 text-center">
    <p>&copy; 2026 BDU Smart Store. All rights reserved.</p>
  </footer>
);
