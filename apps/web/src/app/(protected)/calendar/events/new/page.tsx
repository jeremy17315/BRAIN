import { CalendarEventForm } from '@/components/productivity/calendar-event-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategories, getProjects } from '@/lib/content-api';

export default async function NewCalendarEventPage() {
  const [categories, projects] = await Promise.all([
    getCategories(),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  return (
    <div className="mx-auto max-w-3xl">
      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-2xl text-[#111c3d]">Nouvel événement</CardTitle>
          <CardDescription>Ajoutez un événement personnel ou lié à un projet.</CardDescription>
        </CardHeader>
        <CardContent>
          <CalendarEventForm categories={categories} projects={projects.items} />
        </CardContent>
      </Card>
    </div>
  );
}
