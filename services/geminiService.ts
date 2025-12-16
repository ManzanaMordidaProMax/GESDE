import { GoogleGenAI } from "@google/genai";
import { Task, User, TaskStatus } from '../types';

const getClient = () => {
    // NOTE: In a real production app, this key should be proxied or strictly env controlled.
    // The prompt guidelines state to use process.env.API_KEY directly.
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzeWorkload = async (tasks: Task[], users: User[]): Promise<string> => {
  try {
    const ai = getClient();
    
    // Prepare context for Gemini
    const pendingTasks = tasks.filter(t => t.status !== TaskStatus.COMPLETED);
    const overdueTasks = pendingTasks.filter(t => new Date(t.deadline).getTime() < Date.now());
    
    const context = `
      Actúa como un experto gestor de proyectos. Analiza los siguientes datos del equipo:
      Total Trámites Pendientes: ${pendingTasks.length}
      Trámites Vencidos: ${overdueTasks.length}
      Personal Activo: ${users.length}
      
      Lista de tareas urgentes (título y responsable):
      ${overdueTasks.slice(0, 5).map(t => `- ${t.title} (Asignado a: ${users.find(u => u.id === t.assigneeId)?.name || 'Sin asignar'})`).join('\n')}

      Por favor, genera un resumen ejecutivo breve (máximo 100 palabras) en formato texto plano, dando recomendaciones estratégicas para descongestionar el flujo de trabajo. Sé directo y profesional.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: context,
    });

    return response.text || "No se pudo generar el análisis en este momento.";
  } catch (error) {
    console.error("Error connecting to Gemini:", error);
    return "El servicio de IA no está disponible en este momento. Verifique su configuración de API Key.";
  }
};