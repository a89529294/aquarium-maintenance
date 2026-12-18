import {
  createFileRoute,
  Link,
  useMatchRoute,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { DataTable } from '#/components/data-table.tsx'
import { DeleteRowButton } from '#/components/delete-row-button.tsx'
import { Button } from '#/components/ui/button.tsx'
import { deleteRoomFn, getRooms } from '#/server/rooms.ts'

export const Route = createFileRoute('/_authenticated/rooms/')({
  loader: () => getRooms(),
  component: RoomsPage,
})

type RoomRow = Awaited<ReturnType<typeof getRooms>>[number]

const features = tableFeatures({})
const columnHelper = createColumnHelper<typeof features, RoomRow>()

const columns = columnHelper.columns([
  columnHelper.accessor('name', {
    header: 'Name',
    cell: (info) => <span className="font-medium">{info.getValue()}</span>,
  }),
  columnHelper.accessor('tankCount', {
    header: 'Tanks',
  }),
  columnHelper.display({
    id: 'actions',
    cell: (info) => <DeleteRoomButton room={info.row.original} />,
  }),
])

function RoomsPage() {
  const rooms = Route.useLoaderData()
  const router = useRouter()
  const matchRoute = useMatchRoute()
  const table = useTable({ features, columns, data: rooms })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Rooms</h1>
        <Button asChild>
          <Link to="/rooms/new">
            <Plus /> New room
          </Link>
        </Button>
      </div>

      <DataTable
        table={table}
        colSpan={columns.length}
        onRowClick={(row) =>
          router.navigate({
            to: '/rooms/$roomId',
            params: { roomId: String(row.id) },
          })
        }
        cellClassName={(row) =>
          matchRoute({
            to: '/rooms/$roomId',
            params: { roomId: String(row.id) },
            pending: true,
          })
            ? 'shimmer'
            : undefined
        }
        emptyMessage="No rooms yet"
      />
    </div>
  )
}

function DeleteRoomButton({ room }: { room: RoomRow }) {
  const deleteRoom = useServerFn(deleteRoomFn)
  return (
    <DeleteRowButton
      name={room.name}
      description="This room's tanks will be kept and moved to Unassigned."
      onDelete={() => deleteRoom({ data: room.id })}
    />
  )
}
