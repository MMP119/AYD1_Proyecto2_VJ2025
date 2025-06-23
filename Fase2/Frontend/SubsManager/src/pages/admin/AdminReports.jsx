import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { Bar, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
} from "chart.js";
import url_fetch from '../../enviroment';

// Registrar componentes de Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

export default function ReportDashboard() {
  const [topCompanies, setTopCompanies] = useState([]);
  const [topCategories, setTopCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchReports() {
      try {
        const [compRes, catRes] = await Promise.all([
          fetch(`${url_fetch}/reports?type=top_companies`),
          fetch(`${url_fetch}/reports?type=top_categories`)
        ]);
        if (!compRes.ok || !catRes.ok) throw new Error("Error al obtener datos");
        const compData = await compRes.json();
        const catData = await catRes.json();
        setTopCompanies(compData.data);
        setTopCategories(catData.data);
      } catch (e) {
        setError("No se pudieron cargar los reportes.");
      } finally {
        setLoading(false);
      }
    }
    fetchReports();
  }, []);

  if (loading) return (
    <DashboardLayout>
      <p>Cargando reportes...</p>
    </DashboardLayout>
  );

  if (error) return (
    <DashboardLayout>
      <p className="text-red-600">{error}</p>
    </DashboardLayout>
  );

  // Configurar datos para Bar Chart (Top Companies)
  const companiesChart = {
    labels: topCompanies.map(c => c.CompanyName),
    datasets: [
      {
        label: 'Empleos publicados',
        data: topCompanies.map(c => c.jobs_posted),
        backgroundColor: 'rgba(59, 130, 246, 0.6)', // azul Tailwind
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 1
      }
    ]
  };

  // Configurar datos para Pie Chart (Top Categories)
  const categoriesChart = {
    labels: topCategories.map(a => a.AreaName),
    datasets: [
      {
        label: 'Solicitudes recibidas',
        data: topCategories.map(a => a.applications_count),
        backgroundColor: [
          'rgba(34, 197, 94, 0.6)',  // verde
          'rgba(234, 179, 8, 0.6)'    // amarillo
        ],
        borderColor: [
          'rgba(34, 197, 94, 1)',
          'rgba(234, 179, 8, 1)'
        ],
        borderWidth: 1
      }
    ]
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold mb-6">Reportes</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded-xl shadow">
          <h2 className="text-lg font-semibold mb-2">Empresas con más publicaciones</h2>
          <Bar data={companiesChart} options={{
            responsive: true,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true }}
          }} />
        </div>

        <div className="bg-white p-4 rounded-xl shadow">
          <h2 className="text-lg font-semibold mb-2">Categorías más buscadas</h2>
          <Pie data={categoriesChart} options={{ responsive: true }} />
        </div>
      </div>
    </DashboardLayout>
  );
}
