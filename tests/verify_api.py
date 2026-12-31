"""Quick live smoke test for ShopSphere running on localhost:8080."""
import json
import sys
import urllib.request

BASE = "http://127.0.0.1:8080"


def get_json(path, token=None):
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    req = urllib.request.Request(BASE + path, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode())


def post_json(path, body, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(
        BASE + path, data=json.dumps(body).encode(), headers=headers, method="POST"
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode())


def main():
    health = get_json("/actuator/health")
    assert health["status"] == "UP", health
    print("[OK] Backend health:", health["status"])

    cats = get_json("/api/v1/categories")
    prods = get_json("/api/v1/products?size=1")
    print(f"[OK] NeonDB catalog: {len(cats)} categories, {prods['totalElements']} products")

    cust = post_json("/api/v1/auth/login", {"email": "customer@shopsphere.com", "password": "Shop@123"})
    orders = get_json("/api/v1/orders?page=0&size=5", token=cust["token"])
    print(f"[OK] Customer login & orders: {orders['totalElements']} orders")

    admin = post_json("/api/v1/auth/login", {"email": "admin@shopsphere.com", "password": "Admin@123"})
    dash = get_json("/api/v1/admin/dashboard", token=admin["token"])
    print(f"[OK] Admin dashboard: {dash['totalProducts']} products, {dash['totalOrders']} orders, INR {dash['totalRevenue']}")
    print("\nALL CHECKS PASSED!")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("[FAIL]", e)
        sys.exit(1)
