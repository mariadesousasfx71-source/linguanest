import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import Layout from "@/components/Layout";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Library from "@/pages/Library";
import Chat from "@/pages/Chat";
import Flashcards from "@/pages/Flashcards";
import Quiz from "@/pages/Quiz";
import Voice from "@/pages/Voice";
import Plan from "@/pages/Plan";
import NotFound from "@/pages/NotFound";

export default function App() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                    <Route path="/" element={<Navigate to="/library" replace />} />
                    <Route path="/library" element={<Library />} />
                    <Route path="/chat" element={<Chat />} />
                    <Route path="/chat/:id" element={<Chat />} />
                    <Route path="/flashcards" element={<Flashcards />} />
                    <Route path="/quiz" element={<Quiz />} />
                    <Route path="/voice" element={<Voice />} />
                    <Route path="/plan" element={<Plan />} />
                </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}
