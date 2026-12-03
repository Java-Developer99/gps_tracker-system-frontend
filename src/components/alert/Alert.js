
import React from "react";
import {
  FiBell,
  FiMapPin,
  FiAlertTriangle,
  FiWifiOff,
  FiActivity,
  FiClock,
  FiArrowRight,
  FiShield,
} from "react-icons/fi";

import "../../css/Alert.css";

const upcomingFeatures = [
  {
    icon: <FiMapPin />,
    title: "Geofence Alerts",
    description: "Get notified when vehicles enter or leave designated areas.",
  },
  {
    icon: <FiAlertTriangle />,
    title: "Overspeed Alerts",
    description: "Stay informed whenever a vehicle exceeds its speed limit.",
  },
  {
    icon: <FiWifiOff />,
    title: "Device Offline Alerts",
    description: "Know when a tracking device loses connectivity.",
  },
  {
    icon: <FiActivity />,
    title: "Vehicle Activity",
    description: "Receive updates about unusual vehicle activity.",
  },
];

const Alert = () => {
  return (
    <div className="alert-page">
      <div className="alert-page-header">
        <div>
          <div className="alert-breadcrumb">
            Dashboard <FiArrowRight /> Alerts
          </div>
          <h1>Alerts & Notifications</h1>
          <p>Stay informed about important events across your fleet.</p>
        </div>

        <div className="alert-header-icon">
          <FiBell />
        </div>
      </div>

      <section className="alert-coming-soon">
        <div className="alert-illustration">
          <div className="alert-orbit alert-orbit-one"></div>
          <div className="alert-orbit alert-orbit-two"></div>

          <div className="alert-bell-circle">
            <FiBell />
            <span className="alert-bell-dot"></span>
          </div>

          <div className="alert-floating-icon alert-floating-one">
            <FiShield />
          </div>

          <div className="alert-floating-icon alert-floating-two">
            <FiActivity />
          </div>

          <div className="alert-floating-icon alert-floating-three">
            <FiClock />
          </div>
        </div>

        <div className="alert-status-label">
          <span></span>
          UNDER DEVELOPMENT
        </div>

        <h2>Something smarter is coming!</h2>

        <p className="alert-main-description">
          We're building a smarter notification system to help you monitor
          your fleet, identify important events and stay one step ahead.
        </p>

        <div className="alert-progress-wrapper">
          <div className="alert-progress-info">
            <span>Development in progress</span>
            <span>Coming soon</span>
          </div>
          <div className="alert-progress-track">
            <div className="alert-progress-fill"></div>
          </div>
        </div>
      </section>

      <section className="alert-features-section">
        <div className="alert-section-heading">
          <div>
            <h3>What's coming next?</h3>
            <p>Features planned for your fleet notification center.</p>
          </div>
          <span className="alert-feature-count">04 FEATURES</span>
        </div>

        <div className="alert-feature-grid">
          {upcomingFeatures.map((feature, index) => (
            <div className="alert-feature-card" key={index}>
              <div className="alert-feature-icon">
                {feature.icon}
              </div>
              <div>
                <h4>{feature.title}</h4>
                <p>{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="alert-footer-note">
        <FiShield />
        <span>
          Your fleet data remains protected while we prepare this feature.
        </span>
      </div>
    </div>
  );
};

export default Alert;
