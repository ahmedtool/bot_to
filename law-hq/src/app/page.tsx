import { redirect } from "next/navigation";

/** No public site: the root opens the office dashboard (the auth guard sends signed-out visitors to /admin). */
export default function Home() {
  redirect("/dashboard");
}
