import { useMemo } from 'react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select.tsx'
import { formatDate } from '#/lib/format.ts'
import { deleteTankFn, getTanks } from '#/server/tanks.ts'

export const Route = createFileRoute('/_authenticated/tanks/')({
  validateSearch: (
    search: Record<string, unknown>,
  ): { room?: number | 'unassigned' } => {
    if (search.room === 'unassigned') return { room: 'unassigned' }
    const room = Number(search.room)
    return Number.isInteger(room) && room > 0 ? { room } : {}
  },
  loader: () => getTanks(),
  component: TanksPage,
})

type TankRow = Awaited<ReturnType<typeof getTanks>>['tanks'][number]

const ALL = 'all'
const UNASSIGNED = 'unassigned'

const features = tableFeatures({})
const columnHelper = createColumnHelper<typeof features, TankRow>()

const columns = columnHelper.columns([
  columnHelper.accessor('name', {
    header: 'Name',
    cell: (info) => <span className="font-medium">{info.getValue()}</span>,
  }),
  columnHelper.accessor('roomName', {
    header: 'Room',
    cell: (info) => info.getValue() ?? 'Unassigned',
  }),
  columnHelper.accessor('volumeLiters', {
    header: 'Volume',
    cell: (info) => (info.getValue() ? `${info.getValue()}L` : '—'),
  }),
  columnHelper.accessor((row) => row.lastWaterChange?.performedAt, {
    id: 'lastWaterChange',
    header: 'Last water change',
    cell: (info) => formatDate(info.getValue()),
  }),
  columnHelper.accessor((row) => row.lastFilterClean?.performedAt, {
    id: 'lastFilterClean',
    header: 'Last filter clean',
    cell: (info) => formatDate(info.getValue()),
  }),
  columnHelper.display({
    id: 'actions',
    cell: (info) => <DeleteTankButton tank={info.row.original} />,
  }),
])

function TanksPage() {
  const { rooms, tanks } = Route.useLoaderData()
  const { room } = Route.useSearch()
  const router = useRouter()
  const matchRoute = useMatchRoute()
  const roomFilter = room === undefined ? ALL : String(room)

  const setRoomFilter = (value: string) => {
    router.navigate({
      to: '/tanks',
      search:
        value === ALL
          ? {}
          : { room: value === UNASSIGNED ? 'unassigned' : Number(value) },
    })
  }

  const filteredTanks = useMemo(
    () =>
      tanks.filter((tank) => {
        if (room === undefined) return true
        if (room === 'unassigned') return tank.roomId === null
        return tank.roomId === room
      }),
    [tanks, room],
  )

  const table = useTable({ features, columns, data: filteredTanks })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">Tanks</h1>
        <div className="flex items-center gap-2">
          <Select value={roomFilter} onValueChange={setRoomFilter}>
            <SelectTrigger className="w-44" aria-label="Filter by room">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All rooms</SelectItem>
              {rooms.map((r) => (
                <SelectItem key={r.id} value={String(r.id)}>
                  {r.name}
                </SelectItem>
              ))}
              <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
            </SelectContent>
          </Select>
          <Button asChild>
            <Link to="/tanks/new">
              <Plus /> New tank
            </Link>
          </Button>
        </div>
      </div>

      <DataTable
        table={table}
        colSpan={columns.length}
        onRowClick={(row) =>
          router.navigate({
            to: '/tanks/$tankId',
            params: { tankId: String(row.id) },
          })
        }
        cellClassName={(row) =>
          matchRoute({
            to: '/tanks/$tankId',
            params: { tankId: String(row.id) },
            pending: true,
          })
            ? 'shimmer'
            : undefined
        }
        emptyMessage="No tanks found"
      />
    </div>
  )
}

function DeleteTankButton({ tank }: { tank: TankRow }) {
  const deleteTank = useServerFn(deleteTankFn)
  return (
    <DeleteRowButton
      name={tank.name}
      description="Its water tests and maintenance history will be permanently deleted. Its photos will be kept under Unassigned photos."
      onDelete={() => deleteTank({ data: tank.id })}
    />
  )
}
