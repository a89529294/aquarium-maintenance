import { createFileRoute, Outlet } from '@tanstack/react-router'
import { ResourceNotFound } from '#/components/not-found.tsx'

export const Route = createFileRoute('/_authenticated/rooms')({
  component: () => <Outlet />,
  notFoundComponent: () => (
    <ResourceNotFound title="Room not found" to="/rooms" label="rooms" />
  ),
})
