import { CandidateApply } from "../../../components/adentra-app";

export default async function ApplyPage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  return <CandidateApply slug={slug}/>;
}
