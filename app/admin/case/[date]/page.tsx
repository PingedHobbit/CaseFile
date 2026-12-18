import { CaseEditor } from "@/components/admin/CaseEditor";

export default function EditCasePage({ params }: { params: { date: string } }) {
  return <CaseEditor date={params.date} />;
}
