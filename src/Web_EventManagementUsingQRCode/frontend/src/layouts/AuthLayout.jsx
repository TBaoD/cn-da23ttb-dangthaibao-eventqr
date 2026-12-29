import Header from "../components/Header";
import Footer from "../components/Footer";
import "../styles/Layout.css";

function AuthLayout({ children }) {
    return (
        <div className="page-layout">
            <Header guest={true} />

            <main className="page-content">
                {children}
            </main>

            <Footer />
        </div>
    );
}

export default AuthLayout;