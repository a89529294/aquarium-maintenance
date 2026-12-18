import { useState } from 'react'
import { LayoutGroup, motion } from 'motion/react'
import {
  createFileRoute,
  Link,
  notFound,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Droplets, Filter, FlaskConical, Pencil, Trash2 } from 'lucide-react'
import { BackButton } from '#/components/back-button.tsx'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog.tsx'
import { Button } from '#/components/ui/button.tsx'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '#/components/ui/card.tsx'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '#/components/ui/tabs.tsx'
import { useGoBack } from '#/hooks/use-go-back.ts'
import { useSubmit } from '#/hooks/use-submit.ts'
import { formatDate, formatDateTime, summarizeTest } from '#/lib/format.ts'
import { deleteTankFn, getTank } from '#/server/tanks.ts'

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'water-tests', label: 'Water tests' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'photos', label: 'Photos' },
]

export const Route = createFileRoute('/_authenticated/tanks/$tankId/')({
  loader: async ({ params }) => {
    const tank = await getTank({ data: Number(params.tankId) })
    if (!tank) throw notFound()
    return tank
  },
  component: TankDetailPage,
})

function TankDetailPage() {
  const tank = Route.useLoaderData()
  const router = useRouter()
  const deleteTank = useServerFn(deleteTankFn)
  const { submit, pending: deleting, error: deleteError } = useSubmit()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [tab, setTab] = useState('overview')
  const goBack = useGoBack({ to: '/tanks' })

  const onDelete: React.MouseEventHandler<HTMLButtonElement> = (e) =>
    submit(async () => {
      e.preventDefault()
      await deleteTank({ data: tank.id })
      setDeleteOpen(false)
      router.invalidate()
      goBack()
    })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <BackButton fallback="/tanks" className="mt-1" />
          <div>
            <h1 className="font-display text-2xl font-bold">{tank.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {tank.room ? (
                <Link
                  to="/rooms/$roomId"
                  params={{ roomId: String(tank.room.id) }}
                  className="hover:underline"
                >
                  {tank.room.name}
                </Link>
              ) : (
                'Unassigned'
              )}
              {tank.lengthCm && tank.widthCm && tank.heightCm
                ? ` · ${tank.lengthCm} × ${tank.widthCm} × ${tank.heightCm} cm · ${tank.volumeLiters}L`
                : ''}
              {tank.setupDate ? ` · Set up ${formatDate(tank.setupDate)}` : ''}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/tanks/$tankId/edit" params={{ tankId: String(tank.id) }}>
              <Pencil /> Edit
            </Link>
          </Button>
          <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 /> Delete
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <LayoutGroup id="tank-tabs">
          <TabsList className="w-full justify-start overflow-x-auto">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="group-data-[variant=default]/tabs-list:data-[state=active]:shadow-none data-[state=active]:bg-transparent dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-transparent outline-none"
              >
                {tab === t.value && (
                  <motion.span
                    layoutId="tank-tab-pill"
                    className="absolute inset-0 rounded-md bg-background shadow-sm dark:border dark:border-input dark:bg-input/30"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                  />
                )}
                <span className="relative">{t.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </LayoutGroup>

        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Droplets className="size-4" /> Last water change
                </CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold">
                {formatDateTime(tank.lastWaterChange?.performedAt)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Filter className="size-4" /> Last filter clean
                </CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold">
                {formatDateTime(tank.lastFilterClean?.performedAt)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <FlaskConical className="size-4" /> Latest water test
                </CardTitle>
              </CardHeader>
              <CardContent>
                {tank.latestTest ? (
                  <>
                    <div className="text-lg font-semibold">
                      {formatDateTime(tank.latestTest.testedAt)}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {summarizeTest(tank.latestTest)}
                    </div>
                  </>
                ) : (
                  <div className="text-lg font-semibold">—</div>
                )}
              </CardContent>
            </Card>
          </div>

          {tank.notes && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm whitespace-pre-wrap">
                {tank.notes}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="water-tests" className="mt-4">
          <p className="text-sm text-muted-foreground">
            Water test history — coming in step 4.
          </p>
        </TabsContent>
        <TabsContent value="maintenance" className="mt-4">
          <p className="text-sm text-muted-foreground">
            Maintenance log — coming in step 3.
          </p>
        </TabsContent>
        <TabsContent value="photos" className="mt-4">
          <p className="text-sm text-muted-foreground">
            Photo gallery — coming in step 5.
          </p>
        </TabsContent>
      </Tabs>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {tank.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its water tests and maintenance history will be permanently
              deleted. Its photos will be kept under Unassigned photos.
            </AlertDialogDescription>
            {deleteError && (
              <p className="text-sm text-destructive">{deleteError}</p>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete tank'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
