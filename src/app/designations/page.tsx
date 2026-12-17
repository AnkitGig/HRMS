import MasterCrudPage from "@/components/MasterCrudPage";

export default function DesignationsPage() {
  return (
    <MasterCrudPage
      title="Designations"
      subtitle="Manage job titles and seniority levels across departments"
      endpoint="/api/designations"
      columns={[
        { key: "title", label: "Designation Title" },
        { key: "department", label: "Department" },
        { key: "level", label: "Level" },
        { key: "status", label: "Status" },
      ]}
      fields={[
        { key: "title", label: "Designation Title", required: true },
        { key: "department", label: "Department", required: true },
        {
          key: "level",
          label: "Level",
          type: "select",
          options: ["Junior", "Mid-Level", "Senior", "Lead", "Manager", "Executive"],
        },
      ]}
    />
  );
}
