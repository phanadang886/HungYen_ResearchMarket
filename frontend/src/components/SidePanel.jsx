import { useCallback, useEffect, useState } from "react";

// Đối chiếu tên biến với frontend/.env.example
const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const styles = {
    panel: { padding: 16, fontFamily: "sans-serif" },
    heading: { margin: "0 0 12px", fontSize: 18 },
    summary: {
        border: "1px solid #ccd5d1",
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
        background: "#fff",
    },
    total: { display: "block", fontSize: 28 },
    list: { listStyle: "none", margin: 0, padding: 0 },
    card: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "10px 12px",
        marginBottom: 8,
        border: "1px solid #ddd",
        borderRadius: 8,
        background: "#fff",
        cursor: "pointer",
    },
    error: { color: "#b00020" },
    muted: { color: "#666" },
};

/**
 * visibleIds (mảng id lớp đang bật) và onToggle(id) do App.jsx truyền vào.
 * Nếu chưa truyền, panel tự giữ trạng thái để chạy thử độc lập.
 */
export default function SidePanel({ visibleIds, onToggle }) {
    const [layers, setLayers] = useState([]);
    const [status, setStatus] = useState("loading"); // loading | ready | error
    const [errorMsg, setErrorMsg] = useState("");
    const [hidden, setHidden] = useState([]);

    const load = useCallback(async (signal) => {
        setStatus("loading");
        setErrorMsg("");
        try {
            const res = await fetch(`${API_BASE}/api/layers`, { signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setLayers(data.layers ?? []);
            setStatus("ready");
        } catch (err) {
            if (err.name !== "AbortError") {
                setErrorMsg(err.message);
                setStatus("error");
            }
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        load(controller.signal);
        return () => controller.abort();
    }, [load]);

    const isOn = (id) => (visibleIds ? visibleIds.includes(id) : !hidden.includes(id));

    const toggle = (id) => {
        if (onToggle) return onToggle(id);
        setHidden((h) => (h.includes(id) ? h.filter((x) => x !== id) : [...h, id]));
    };

    const count = (l) => l.featureCount ?? 0;
    const total = layers.reduce((sum, l) => sum + count(l), 0);
    const shown = layers.filter((l) => isOn(l.id)).reduce((sum, l) => sum + count(l), 0);
    const fmt = (n) => n.toLocaleString("vi-VN");

    return (
        <aside style={styles.panel} aria-label="Bảng điều khiển lớp dữ liệu">
            <h2 style={styles.heading}>Lớp dữ liệu Hưng Yên</h2>

            {status === "loading" && (
                <p style={styles.muted} role="status">
                    Đang tải danh sách lớp…
                </p>
            )}

            {status === "error" && (
                <div role="alert">
                    <p style={styles.error}>Không tải được danh sách lớp ({errorMsg}).</p>
                    <p style={styles.muted}>Kiểm tra backend đã chạy ở {API_BASE} chưa.</p>
                    <button type="button" onClick={() => load()}>
                        Tải lại
                    </button>
                </div>
            )}

            {status === "ready" && layers.length === 0 && (
                <p style={styles.muted}>Chưa có lớp dữ liệu nào.</p>
            )}

            {status === "ready" && layers.length > 0 && (
                <>
                    <div style={styles.summary}>
                        <strong style={styles.total}>{fmt(total)}</strong>
                        <span>
                            đối tượng trong {layers.length} lớp, đang bật {fmt(shown)}
                        </span>
                    </div>

                    <ul style={styles.list}>
                        {layers.map((l) => (
                            <li key={l.id}>
                                <label style={styles.card}>
                                    <input
                                        type="checkbox"
                                        checked={isOn(l.id)}
                                        onChange={() => toggle(l.id)}
                                    />
                                    <span style={{ flex: 1 }}>{l.name}</span>
                                    <strong>{l.featureCount != null ? fmt(l.featureCount) : "—"}</strong>
                                </label>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </aside>
    );
}