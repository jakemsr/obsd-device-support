import ListDevices from "@/app/components/search/ListDevices";
import { searchDevices } from "@/app/search/actions";


interface SearchDevicesProps {
  search: string;
  bus: string;
  devType: string;
}

export default async function SearchDevices({ search, bus, devType }: SearchDevicesProps) {

  const result = await searchDevices(search, bus, devType);
  if (!result.ok) {
    return <div>Error loading devices, please try again</div>;
  }

  return (
    <ListDevices
      devices={result.data}
      search={search}
    />
  )
}