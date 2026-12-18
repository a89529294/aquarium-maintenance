import { createFileRoute, Outlet } from '@tanstack/react-router'
import { ResourceNotFound } from '#/components/not-found.tsx'

export const Route = createFileRoute('/_authenticated/tanks')({
  component: () => <Outlet />,
  notFoundComponent: () => (
    <ResourceNotFound title="Tank not found" to="/tanks" label="tanks" />
  ),
})
