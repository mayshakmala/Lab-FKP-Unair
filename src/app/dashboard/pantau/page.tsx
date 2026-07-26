export default function PantauPage() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Pantau Penggunaan Hari Ini</h1>
        <p className="text-gray-500 mt-1">Monitoring aktivitas laboratorium secara real-time</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Ruangan Digunakan</h2>
          <div className="space-y-3">
            <RoomCard name="Lab Biologi Dasar" user="Ahmad Fauzi" time="08:00 - 12:00" />
            <RoomCard name="Lab Kimia (R. 201)" user="Siti Nurhaliza" time="09:00 - 15:00" />
            <RoomCard name="Lab Komputer" user="Budi Santoso" time="10:00 - 14:00" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Alat Dipinjam</h2>
          <div className="space-y-3">
            <ToolCard name="Mikroskop Binokuler" user="Dewi Lestari" eta="16:00" />
            <ToolCard name="pH Meter Digital" user="Rudi Hermawan" eta="14:30" />
            <ToolCard name="Spektrofotometer" user="Ani Wijaya" eta="13:00" />
          </div>
        </div>
      </div>
    </div>
  )
}

function RoomCard({ name, user, time }: { name: string; user: string; time: string }) {
  return (
    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
      <div>
        <p className="text-sm font-medium text-gray-900">{name}</p>
        <p className="text-xs text-gray-500">{user}</p>
      </div>
      <span className="text-xs font-medium text-blue-700">{time}</span>
    </div>
  )
}

function ToolCard({ name, user, eta }: { name: string; user: string; eta: string }) {
  return (
    <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
      <div>
        <p className="text-sm font-medium text-gray-900">{name}</p>
        <p className="text-xs text-gray-500">{user}</p>
      </div>
      <span className="text-xs font-medium text-amber-700">Kembali: {eta}</span>
    </div>
  )
}
