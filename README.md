
# EHAzone: Internal Zero Trust Network Access

EHAzone is an internal company application designed to manage WireGuard-based remote access using policy-based control, inspired by Firezone.

## 1. Architecture Explanation

### Components
1.  **Control Plane (EHAzone Web App/API):** Central management server. Handles authentication, policy enforcement logic, key management, and configuration distribution.
2.  **Data Plane (Gateways):** Lightweight Linux servers running WireGuard. They act as ingress points into specific network sites.
3.  **Clients:** User devices running standard WireGuard clients or a EHAzone agent.

### Flow
- **Authentication:** User logs in via JWT.
- **Config Generation:** API generates a unique WireGuard keypair (client-side or server-side) and assigns a virtual IP.
- **Access Control:** The Control Plane calculates "AllowedIPs" based on Policies assigned to the Actor and pushes updates to the Gateways.
- **Direct Tunnel:** Client traffic flows directly to Gateways via WireGuard. No traffic passes through the Control Plane.

---

## 2. Tech Stack
- Frontend: React + Tailwind + Lucide Icons
- Backend: (Conceptual) Node.js/Go
- Protocol: WireGuard

---

## 3. Operational Guide
Refer to the dashboard for managing Sites, Actors, Resources, and Policies. EHAzone provides granular control over who can access what infrastructure resources.
