import React , {useEffect , useState} from 'react';
import {useDispatch, useSelector} from "react-redux";
import MainPage from "../main-page/main-page";
import {ShopPage, CartPage, ItemPage} from '../pages';
import Footer from "../footer/";
import Audio from "../audio/audio";
import Video from "../video/video";
import History from "../history/history";
import FullHistory from "../history/full-history";
import Musicians from "../musicians/musicians";
import Concerts from "../concerts/concerts";
import Events from "../events/events";
import FunClub from "../fun-club/fun-club";
import AppHeader from '../app-header/app-header';
import RegistAuthentification from "../RegistAuthentification/RegistAuthentification";
import {SuccessPayment} from "../successPayment";
import {CancelPayment} from "../cancelPayment";
import Checkout from "../../checkout/checkout";
import {Router, Route, Switch} from 'react-router-dom';
import {ACCESS_TOKEN, API_BASE_URL} from "../constants";
import Alert from "react-s-alert";
import SockJsClient from 'react-stomp';
import {getCurrentUser, getAllChatMessages} from "../util/APIUtils";
import { DateTime } from 'luxon';
import history from "../history";
import './app.scss';
import {AiChatWidget} from "../../ui/AiChatWidget";
import {addedToCart, deleteFromCart, menuError, menuLoaded, menuRequested} from "../../actions";
import RestoService from "../../services/resto-service";



const App = () => {

    const [authenticated , setAuthenticated] = useState(false);
    const [currentUser , setCurrentUser] = useState( null);
    const [loading , setLoading] = useState( false);
    const [data, setData] = useState([{sender: null, senderImg: null, date: null, content: null, id: 1, type: null}]);
    const [message, setText] = useState("");
    const goods = useSelector(state => state.mainReducer)
    const dispatch = useDispatch();

    useEffect(()=>{
        loadCurrentlyPostedMessages();
        setAuthenticated(localStorage.getItem('authenticated')==='true');
        setCurrentUser(JSON.parse(localStorage.getItem('currentUser')));
    },[])

    const handleLogout = () => {
        localStorage.removeItem(ACCESS_TOKEN);
        localStorage.removeItem('authenticated');
        localStorage.removeItem('currentUser');
        setAuthenticated(false);
        setCurrentUser(null);
        Alert.success("You're safely logged out!");
        history.push({
            pathname: '/'
        })
    };

    const loadCurrentlyPostedMessages = () =>  {
        getAllChatMessages().then(response => {
            setData(response.map((elem)=>{
                return {...elem,
                    date: typeof(elem.date) == "number" ?
                        DateTime.fromMillis(elem.date).toString() :
                        DateTime.fromISO(elem.date).toString()
                };
            }));
        }).catch(error => {
            console.log('Error in loading posted messages')
        });
    }

    const loadCurrentlyLoggedInUser = () => {
        setLoading(true);

        getCurrentUser()
            .then(response => {
                setAuthenticated(true)
                localStorage.setItem('authenticated','true')
                localStorage.setItem('currentUser',JSON.stringify(response))
                setCurrentUser(response)
                setLoading(false)
            }).catch(error => {
            setLoading(false)
        });
    }

    const handleUiCommand = (cmd) => {
        switch (cmd.action) {
            case 'NAVIGATE':
                if (cmd.target) {
                    history.push({
                        pathname: cmd.target
                    });
                }
                break;
            case 'ITEM_ADD_TO_CART':
                if (goods.menu && goods.menu.length) {
                    cmd.params.items
                        .forEach(item => {
                            for(let i = 0; i < item.qtty; i++) {
                                dispatch(addedToCart(item.id))
                            }
                        })
                    return;
                }
                dispatch(menuRequested());
                new RestoService().getMenuItems()
                    .then(res => {
                        console.log(res);
                        dispatch(menuLoaded(res));
                        cmd.params.items
                            .forEach(item => {
                                for(let i = 0; i < item.qtty; i++) {
                                    dispatch(addedToCart(item.id))
                                }
                            })
                    })
                    .catch(() => dispatch(menuError()));
                break;
            case 'ITEM_REMOVE_FROM_CART':
                if (goods.items && goods.items.length) {
                    cmd.params.items
                        .forEach(item => {
                            if (goods.items.some(itm => itm.id === item.id)) {
                                dispatch(deleteFromCart(item.id))
                            }
                        })
                }
                break;
            default:
                break;
        }
    };

    return (
        <Router history={history}>
        <div className="container main-background">
            <AppHeader loadCurrentlyLoggedInUser={loadCurrentlyLoggedInUser} authenticated = {authenticated}
                       currentUser={currentUser} loading={loading} handleLogout={handleLogout}/>
            <Switch>
                <Route path = '/'  exact component={MainPage}/>
                <Route path = '/history'  exact component={History}/>
                <Route path = '/full-history'  exact component={FullHistory}/>
                <Route path = '/musicians'  exact component={Musicians}/>
                <Route path = '/audio' exact component={Audio}/>
                <Route path = '/video' exact component={Video}/>
                <Route path = '/concerts' exact component={Concerts}/>
                <Route path = '/events' exact component={Events}/>
                <Route path = '/shop' exact component={ShopPage}/>
                <Route path = '/fun-club' exact render={()=><FunClub  message={message}
                 data ={data} authenticated = {authenticated}
                 setData = {setData} setText = {setText}  currentUser = {currentUser}/>}/>
                <Route path = '/shop/cart' exact component={CartPage}/>
                <Route path = '/history-footer' exact component={History}/>
                <Route path = '/audio-footer' exact component={Audio}/>
                <Route path = '/musicians-footer' exact component={Musicians}/>
                <Route path = '/video-footer' exact component={Video}/>
                <Route path = '/concerts-footer' exact component={Concerts}/>
                <Route path = '/events-footer' exact component={Events}/>
                <Route path = '/shop-footer' exact component={ShopPage}/>
                <Route path = '/fun-club-footer' exact render={()=><FunClub message={message}
                data ={data} authenticated = {authenticated}
                setData = {setData} setText = {setText}  currentUser = {currentUser}/>}/>
                <Route path = '/registration' render={()=><RegistAuthentification authenticated = {authenticated}
                    currentUser={currentUser} loading={loading} handleLogout={handleLogout} loadCurrentlyLoggedInUser={loadCurrentlyLoggedInUser}/>}/>
                <Route path="/checkout" exact component={Checkout}/>
                <Route path="/checkout/success-payment/:id" exact component={SuccessPayment}/>
                <Route path="/checkout/cancel-payment/:id" exact component={CancelPayment}/>
                <Route path = '/shop/:id'  component={ItemPage}/>
            </Switch>
        </div>
            <SockJsClient
                url={API_BASE_URL+'/ws'}
                topics={[API_BASE_URL+'/topic/public']}
                onConnect={() => {
                    console.log("Connected to chat");
                }}
                onDisconnect={() => {
                    console.log("Disconnected from chat");
                }}
                onMessage={(msg) => {
                    if (msg){
                        console.log(msg);
                        const newItem = {...msg, date: DateTime.fromISO(msg.date).toString()}
                        setData([...data, newItem]);
                    }else return}}
            />
            <AiChatWidget
                authToken={localStorage.getItem(ACCESS_TOKEN)}
                onExecuteUiCommand={handleUiCommand}
            />
            <Footer/>
        </Router>
    )
}
export default App;
