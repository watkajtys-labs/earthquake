export const exportToCSV = (data, filename = "earthquake_export.csv") => {
    if (!data || data.length === 0) return;

    // Define columns
    const headers = ["id", "time", "magnitude", "place", "longitude", "latitude", "depth", "url"];
    
    // Convert to CSV string
    const csvRows = [
        headers.join(","), // header row
        ...data.map(event => {
            return [
                event.id,
                new Date(event.event_time).toISOString(),
                event.magnitude,
                `"${(event.place || "").replace(/"/g, '""')}"`,
                event.longitude,
                event.latitude,
                event.depth,
                event.url
            ].join(",");
        })
    ].join("\n");

    triggerDownload(csvRows, "text/csv;charset=utf-8;", filename);
};

export const exportToJSON = (data, filename = "earthquake_export.json") => {
    if (!data || data.length === 0) return;

    const jsonString = JSON.stringify(data, null, 2);
    triggerDownload(jsonString, "application/json;charset=utf-8;", filename);
};

const triggerDownload = (content, mimeType, filename) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};
