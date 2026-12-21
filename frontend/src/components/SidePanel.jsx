import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const styles = {
    panel: { padding: 16, fontFamily: "sans-serif" },
    card: {
        display: "flex",
        justifyContent: "space-between",
        padding: "10px 12px",
        marginBottom: 8,
        border: "1px solid #ddd",
        borderRadius: 8,
        background: "#fff",
    },
    error: { color: "#b00020" },
    muted: { color: "#666" },
};

export default function SidePanel() {
    const [layers, setLayers] = useState([]);
    const [status, setStatus] = useState("loading"); // loading | ok | error
    const [errorMsg, setErrorMsg] = useState("");

    useEffect(() => {
        let cancelled = false;

        fetch(`${API_BASE}/api/layers`)
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then((data) => {
                if (cancelled) return;
                setLayers(data.layers || []);
                setStatus("ok");
            })
            .catch((err) => {
                if (cancelled) return;
                setErrorMsg(err.message);
                setStatus("error");
            });

        return () => {
            cancelled = true;
        };
    }, []);

    if (status === "loading") {
        return <aside style={styles.panel}><p style={styles.muted}>Đang tải dữ liệu…</p></aside>;
    }

    if (status === "error") {
        return (
            <aside style={styles.panel}>
                <p style={styles.error}>Không tải được danh sách lớp ({errorMsg}).</p>
                <p style={styles.muted}>Kiểm tra backend đã chạy ở {API_BASE} chưa.</p>
            </aside>
        );
    }

    if (layers.length === 0) {
        return <aside style={styles.panel}><p style={styles.muted}>Chưa có lớp dữ liệu nào.</p></aside>;
    }

    return (
        <aside style={styles.panel}>
            <h2>Thống kê dữ liệu</h2>
            {layers.map((layer) => (
                <div key={layer.id} style={styles.card}>
                    <span>{layer.name}</span>
                    <strong>{layer.featureCount?.toLocaleString("vi-VN") ?? "—"}</strong>
                </div>
            ))}
        </aside>
    );
}