import MasterDataManagementView from "./MasterDataManagementView";

export default function ItemsManagementView({ onNavigate }) {
  return <MasterDataManagementView kind="items" onNavigate={onNavigate} />;
}
