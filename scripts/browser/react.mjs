/* The browser bundles' React: one copy for the page, as window.React, window.ReactDOM (react-dom with react-dom/client,
 * so ReactDOM.createRoot works) and window.ReactJSXRuntime. */
import * as React from "react";
import * as ReactDOM from "react-dom";
import * as ReactDOMClient from "react-dom/client";
import * as ReactJSXRuntime from "react/jsx-runtime";

window.React = React;
window.ReactDOM = { ...ReactDOM, ...ReactDOMClient };
window.ReactJSXRuntime = ReactJSXRuntime;
