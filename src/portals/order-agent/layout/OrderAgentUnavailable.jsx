import { useNavigate } from "react-router-dom";
import { AuthCard } from "../../../shared/auth/AuthCard";
import { Button } from "../../../shared/ui/ui";

export default function OrderAgentUnavailable() {
  const navigate = useNavigate();
  return (
    <AuthCard title="Order agent panel is off" subtitle="It is not turned on for this site yet. Ask your developer to turn it on.">
      <Button className="w-full" onClick={() => navigate("/admin")}>Back to admin</Button>
    </AuthCard>
  );
}
