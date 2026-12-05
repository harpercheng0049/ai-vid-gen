import { SignUp } from "@clerk/nextjs";
import AuthScreen from "@/app/_components/AuthScreen";
import { clerkAppearance } from "@/app/_components/clerkAppearance";
export default function Page() {
  return <AuthScreen signup><SignUp appearance={{ ...clerkAppearance, elements: { rootBox: { width: "100%" }, cardBox: { width: "100%", boxShadow: "none" }, card: { border: "1px solid #ffffff18" } } }} /></AuthScreen>;
}
