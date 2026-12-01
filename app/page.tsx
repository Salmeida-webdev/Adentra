import AdentraApp from "../components/adentra-app";
import { connection } from "next/server";

export default async function Home() {
  await connection();
  return <AdentraApp />;
}
