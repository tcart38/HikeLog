import { redirect } from "next/navigation"

/** People used to live here too. One People page now: cards plus the add / merge tools. */
export default function SettingsPeopleRedirect() {
  redirect("/people#manage")
}
