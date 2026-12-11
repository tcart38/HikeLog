import type { Metadata } from "next"

import { PageHeader } from "@/components/page-header"
import { ExportPanel, WeatherBackfill } from "@/components/settings/export-panel"
import { Section } from "@/components/settings/section"
import { get } from "@/lib/db"
import { requireUser } from "@/lib/queries"
import { hikesMissingWeather } from "@/lib/weather"

export const metadata: Metadata = { title: "Export & backup" }

export default async function SettingsDataPage() {
  const user = await requireUser()
  const mediaCount = get<{ n: number }>("SELECT COUNT(*) n FROM hike_media")!.n
  const missing = hikesMissingWeather(1).remaining + hikesMissingWeather(1).ids.length

  return (
    <>
      <PageHeader title="Export & backup" description="Take your data out, back it up, and fill in weather. To bring hikes in, see Import hikes." />
      <div className="flex max-w-3xl flex-col gap-8">
        <Section id="export" title="Export your data" description="Your data is yours. Download it any time.">
          <ExportPanel isAdmin={!!user.is_admin} mediaCount={mediaCount} />
        </Section>
        <Section id="weather" title="Weather" description="Hikes get daily temperature, wind and snowfall from Open-Meteo, looked up at the highest peak on the hike. You can also import it one hike at a time from a hike's page.">
          <WeatherBackfill missing={missing} />
        </Section>
      </div>
    </>
  )
}
