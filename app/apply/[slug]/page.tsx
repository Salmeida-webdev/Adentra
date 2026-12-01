import { CandidateApply } from "../../../components/adentra-app";
import { connection } from "next/server";

export default async function ApplyPage({params}:{params:Promise<{slug:string}>}) {
  await connection();
  const {slug}=await params;
  return <CandidateApply slug={slug}/>;
}
