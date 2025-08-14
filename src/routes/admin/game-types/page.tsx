import AdminLayout from "@/Components/AdminLayout";
import GameTypesTable from "@/Components/admin/GameTypesTable";

export default function GameTypesPage() {
  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-900 text-white">
        {/* Header */}
        <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-yellow-400">Game Types Management</h1>
              <p className="text-gray-400 mt-1">Configure game categories, routes, and access controls</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <GameTypesTable />
        </div>
      </div>
    </AdminLayout>
  );
}
