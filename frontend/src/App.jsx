import { useEffect } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import GamesPage from './pages/GamesPage.jsx';
import PlayersPage from './pages/PlayersPage.jsx';
import TeamsPage from './pages/TeamsPage.jsx';
import ComparePage from './pages/ComparePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import LeaguePage from './pages/LeaguePage.jsx';

const pages = {
    '/': { Page: PlayersPage, title: 'MLB Stats Central' },
    '/teams.html': { Page: TeamsPage, title: 'MLB Stats Central - Teams' },
    '/games.html': { Page: GamesPage, title: 'MLB Stats Central - Games' },
    '/compare.html': { Page: ComparePage, title: 'MLB Stats Central - Compare' },
    '/my-league.html': { Page: LeaguePage, title: 'MLB Stats Central - My League' },
    '/login.html': { Page: LoginPage, title: 'MLB Stats Central - Login' },
    '/register.html': { Page: RegisterPage, title: 'MLB Stats Central - Register' },
};

export default function App() {
    const path = window.location.pathname;
    const activePath = Object.hasOwn(pages, path) ? path : '/';
    const { Page, title } = pages[activePath];

    useEffect(() => {
        document.title = title;
    }, [title]);

    return (
        <>
            <Header activePath={activePath} />
            <main id="main-content" tabIndex={-1}>
                <Page />
            </main>
            <Footer />
        </>
    );
}
