
import { useNavigate } from "react-router-dom";
import OrganizationFilter from "../common/OrganizationFilter";

function LiveFilterPage() {
    const navigate = useNavigate();

    const handleApply = (filters) => {
        navigate("/live/map", {
            state: { filters },
        });
    };

    return (
        <OrganizationFilter
            onApply={handleApply}
            buttonLabel="Live View"
        />
    );
}

export default LiveFilterPage;
