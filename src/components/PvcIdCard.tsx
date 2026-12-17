"use client";

import React from "react";
import { QRCodeCanvas } from "qrcode.react";
import { formatPermanentAddress } from "@/lib/constants";
import type { Member } from "@/types/member";

interface PvcIdCardProps {
  member: Member;
  siteUrl: string;
}

function formatDobSlash(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
}

function CardBackgroundImage({ src = "/card-bg.png" }: { src?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        zIndex: 0,
        pointerEvents: "none",
      }}
    />
  );
}

/**
 * Landscape CR80 / ATM Card — Front (Data Side)
 * Size: 85.6mm x 54mm (514px x 324px)
 */
export function PvcIdCardFront({ member, siteUrl }: PvcIdCardProps) {
  const verifyUrl = `${siteUrl.replace(/\/$/, "")}/verify/${member.membership_id ?? ""}`;
  const fullAddress = formatPermanentAddress(member).toUpperCase();

  return (
    <div
      style={{
        width: "514px",
        height: "324px",
        position: "relative",
        overflow: "hidden",
        borderRadius: "14px",
        backgroundColor: "#f8f7f2",
        color: "#0f172a",
        fontFamily: "Inter, Arial, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <CardBackgroundImage />

      {/* Top-right Title */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: "7px",
          padding: "16px 24px 0 24px",
        }}
      >
        <span
          style={{
            width: "8px",
            height: "8px",
            backgroundColor: "#d49b27",
            display: "inline-block",
          }}
        />
        <span
          style={{
            fontSize: "14px",
            fontWeight: 800,
            letterSpacing: "0.9px",
            color: "#064e2b",
            textTransform: "uppercase",
          }}
        >
          MEMBERSHIP CARD
        </span>
      </div>

      {/* Main Body */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          alignItems: "flex-start",
          gap: "14px",
          padding: "46px 18px 12px 22px",
          height: "calc(100% - 36px)",
          boxSizing: "border-box",
        }}
      >
        {/* Left Column: Photo + ID Badge */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "8px",
            width: "120px",
            flexShrink: 0,
            marginTop: "6px",
          }}
        >
          <div
            style={{
              width: "116px",
              height: "138px",
              borderRadius: "12px",
              backgroundColor: "#ffffff",
              border: "2.5px solid #d49b27",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 10px rgba(6, 78, 43, 0.18)",
            }}
          >
            {member.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={member.photo_url}
                alt={member.full_name}
                crossOrigin="anonymous"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#064e2b",
                }}
              >
                NO PHOTO
              </span>
            )}
          </div>

          <div
            style={{
              width: "100%",
              backgroundColor: "#064e2b",
              color: "#ffffff",
              border: "1.5px solid #d49b27",
              borderRadius: "6px",
              padding: "5px 6px",
              textAlign: "center",
              fontSize: "12.5px",
              fontWeight: 800,
              letterSpacing: "0.4px",
              boxSizing: "border-box",
            }}
          >
            ID : {member.membership_id ?? "HICT-000"}
          </div>
        </div>

        {/* Center/Right Column: Member Details + QR */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            height: "100%",
            paddingTop: "4px",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "96px 8px 1fr",
              rowGap: "6px",
              fontSize: "12px",
              lineHeight: 1.3,
              color: "#0f172a",
            }}
          >
            <span style={{ fontWeight: 700, color: "#064e2b" }}>NAME</span>
            <span style={{ fontWeight: 700, color: "#064e2b" }}>:</span>
            <span style={{ fontWeight: 800, fontSize: "12.5px", textTransform: "uppercase", color: "#0f172a" }}>
              {member.full_name}
            </span>

            <span style={{ fontWeight: 700, color: "#064e2b" }}>DOB</span>
            <span style={{ fontWeight: 700, color: "#064e2b" }}>:</span>
            <span style={{ fontWeight: 600 }}>{formatDobSlash(member.dob)}</span>

            <span style={{ fontWeight: 700, color: "#064e2b" }}>CONTACT</span>
            <span style={{ fontWeight: 700, color: "#064e2b" }}>:</span>
            <span style={{ fontWeight: 600 }}>{member.phone}</span>

            <span style={{ fontWeight: 700, color: "#064e2b" }}>BLOOD GROUP</span>
            <span style={{ fontWeight: 700, color: "#064e2b" }}>:</span>
            <span style={{ fontWeight: 600 }}>{member.blood_group || "—"}</span>

            <span style={{ fontWeight: 700, color: "#064e2b" }}>ADDRESS</span>
            <span style={{ fontWeight: 700, color: "#064e2b" }}>:</span>
            <span
              style={{
                fontWeight: 600,
                fontSize: "11px",
                lineHeight: 1.3,
                wordBreak: "break-word",
                color: "#0f172a",
              }}
            >
              {fullAddress}
            </span>
          </div>

          {/* Bottom-right QR Code */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "flex-end",
              paddingBottom: "0px",
            }}
          >
            <div
              style={{
                backgroundColor: "#ffffff",
                padding: "4px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
              }}
            >
              <QRCodeCanvas
                value={verifyUrl}
                size={320}
                level="M"
                fgColor="#0f172a"
                bgColor="#ffffff"
                style={{ width: "66px", height: "66px", display: "block" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Landscape CR80 / ATM Card — Back (Logo, Two Signatures & Bottom Center Seal)
 * Size: 85.6mm x 54mm (514px x 324px)
 */
export function PvcIdCardBack() {
  return (
    <div
      style={{
        width: "514px",
        height: "324px",
        position: "relative",
        overflow: "hidden",
        borderRadius: "14px",
        backgroundColor: "#f8f7f2",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "56px 24px 8px 24px",
        boxSizing: "border-box",
        fontFamily: "Inter, Arial, sans-serif",
      }}
    >
      <CardBackgroundImage src="/card-bg2.png" />

      {/* Top Block: Logo First, then 2-line Matched-Width Heading */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "2px",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="Hudaibiya Islamic Charitable Trust Logo"
          style={{
            width: "92px",
            height: "92px",
            objectFit: "contain",
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            color: "#043b20",
            lineHeight: 1.05,
          }}
        >
          <div
            style={{
              fontSize: "20px",
              fontWeight: 900,
              letterSpacing: "0.6px",
              textTransform: "uppercase",
            }}
          >
            JAMIA HUDAIBIYA
          </div>
          <div
            style={{
              fontSize: "10.2px",
              fontWeight: 800,
              letterSpacing: "1.65px",
              textTransform: "uppercase",
              marginTop: "1px",
              paddingLeft: "2px",
            }}
          >
            ISLAMIC CHARITABLE TRUST
          </div>
        </div>
      </div>

      {/* Bottom Block: Enlarged Signatures (lifted higher) + Enlarged Center Seal above Bottom Notice */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "2px",
        }}
      >
        <div
          style={{
            width: "100%",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            padding: "0 10px",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "2px",
              marginBottom: "18px",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/sign1.png"
              alt="Gen. Secretary Signature"
              style={{
                width: "106px",
                height: "44px",
                objectFit: "contain",
              }}
            />
            <span
              style={{
                fontSize: "10.5px",
                fontWeight: 700,
                color: "#0f172a",
                letterSpacing: "0.2px",
              }}
            >
              Gen. Secretary
            </span>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/seal.png"
            alt="Hudaibiya Official Seal"
            style={{
              width: "70px",
              height: "70px",
              objectFit: "contain",
            }}
          />

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "2px",
              marginBottom: "18px",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/sign2.png"
              alt="Chairman Signature"
              style={{
                width: "106px",
                height: "44px",
                objectFit: "contain",
              }}
            />
            <span
              style={{
                fontSize: "10.5px",
                fontWeight: 700,
                color: "#0f172a",
                letterSpacing: "0.2px",
              }}
            >
              Chairman
            </span>
          </div>
        </div>

        <div
          style={{
            textAlign: "center",
            fontSize: "10px",
            fontWeight: 700,
            color: "#043b20",
            letterSpacing: "0.1px",
          }}
        >
          This identity card is required for all matters related to Hudaibiya.
        </div>
      </div>
    </div>
  );
}
