import MasterCrudPage from "@/components/MasterCrudPage";

export default function ShiftsPage() {
  return (
    <MasterCrudPage
      title="Shifts"
      subtitle="Configure employee working shifts and grace periods"
      endpoint="/api/shifts"
      columns={[
        { key: "name", label: "Shift Name" },
        { key: "startTime", label: "Start Time" },
        { key: "endTime", label: "End Time" },
        { key: "graceMinutes", label: "Grace (mins)" },
      ]}
      fields={[
        { key: "name", label: "Shift Name", required: true },
        { key: "startTime", label: "Start Time (e.g. 09:30)", required: true },
        { key: "endTime", label: "End Time (e.g. 18:30)", required: true },
        { key: "graceMinutes", label: "Grace Minutes", type: "number" },
      ]}
    />
  );
}
