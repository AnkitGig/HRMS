import MasterCrudPage from "@/components/MasterCrudPage";

export default function LeaveTypesPage() {
  return (
    <MasterCrudPage
      title="Leave Types"
      subtitle="Configure annual leave quotas and leave categories"
      endpoint="/api/leave-types"
      columns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Leave Type" },
        { key: "daysPerYear", label: "Days / Year" },
        { key: "status", label: "Status" },
      ]}
      fields={[
        { key: "name", label: "Leave Type Name", required: true },
        { key: "code", label: "Short Code (e.g. CL)", required: true },
        { key: "daysPerYear", label: "Days Per Year", type: "number", required: true },
      ]}
    />
  );
}
