export async function onRequestGet(context) {
  try {
    const { env, request } = context;
    const url = new URL(request.url);
    
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");
    const depthCategory = url.searchParams.get("depthCategory");
    const minMag = url.searchParams.get("minMag");
    const maxMag = url.searchParams.get("maxMag");

    if (!startDate || !endDate) {
      return new Response("Missing startDate or endDate", { status: 400 });
    }

    const startTs = new Date(startDate).getTime();
    // Inclusive of the end date
    const endTs = new Date(endDate).getTime() + 24 * 60 * 60 * 1000 - 1;

    let query = "SELECT * FROM EarthquakeEvents WHERE event_time >= ? AND event_time <= ?";
    const params = [startTs, endTs];

    if (depthCategory === "shallow") {
      query += " AND depth < 70";
    } else if (depthCategory === "intermediate") {
      query += " AND depth >= 70 AND depth < 300";
    } else if (depthCategory === "deep") {
      query += " AND depth >= 300 AND depth <= 700";
    }

    if (minMag !== null && minMag !== "") {
      query += " AND magnitude >= ?";
      params.push(parseFloat(minMag));
    }
    
    if (maxMag !== null && maxMag !== "") {
      query += " AND magnitude <= ?";
      params.push(parseFloat(maxMag));
    }

    query += " ORDER BY event_time DESC LIMIT 5000";

    const { results } = await env.DB.prepare(query).bind(...params).all();

    return new Response(JSON.stringify(results || []), {
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (e) {
    console.error("Error in search-earthquakes:", e);
    return new Response(`Server error: ${e.message}`, { status: 500 });
  }
}
