import MasterCrudPage from "@/components/MasterCrudPage";

export default function DepartmentsPage() {
  return (
    <MasterCrudPage
      title="Departments"
      subtitle="Manage organizational departments and department heads"
      endpoint="/api/departments"
      columns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Department Name" },
        { key: "head", label: "Department Head" },
        { key: "status", label: "Status" },
      ]}
      fields={[
        { key: "name", label: "Department Name", required: true },
        { key: "code", label: "Code (e.g. ENG)", required: true },
        { key: "head", label: "Department Head" },
        { key: "description", label: "Description" },
      ]}
    />
  );
}
