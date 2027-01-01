import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceDir = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);
const { createClient } = require(path.join(workspaceDir, "node_modules/@supabase/supabase-js"));

// Load .env.local
const envPath = path.join(workspaceDir, ".env.local");
const envContent = fs.readFileSync(envPath, "utf8");
const env = {};
for (const line of envContent.split(/\r?\n/)) {
  const match = line.match(/^([^#=]+)=(.*)$/);
  if (match) {
    env[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, "");
  }
}

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local");
}

const licenceImagePath =
  "C:/Users/Dell/.gemini/antigravity/brain/fde2d157-7c7e-40ad-8a97-436e5533d8e3/.user_uploaded/media_1798786229599_20d86e18.jpg";
const licenceBuffer = fs.readFileSync(licenceImagePath);

const records = [
  { row: 29, fullName: "Kunal Bendre", email: "kunal.bendre@example.com", mobile: "0000000029", bloodGroup: "AB+", address: "29, CIDCO", city: "Jalgaon", hospitalName: "Harmony Hospital", licenseId: "TEST-LIC-0029", licenceNumber: "TEST-HLN-0029" },
  { row: 30, fullName: "Manasi Wagh", email: "manasi.wagh@example.com", mobile: "0000000030", bloodGroup: "AB-", address: "36, Deccan Road", city: "Satara", hospitalName: "MetroCare Hospital", licenseId: "TEST-LIC-0030", licenceNumber: "TEST-HLN-0030" },
  { row: 31, fullName: "Omkar Gokhale", email: "omkar.gokhale@example.com", mobile: "0000000031", bloodGroup: "O+", address: "43, College Road", city: "Nashik", hospitalName: "Sahyadri Care Hospital", licenseId: "TEST-LIC-0031", licenceNumber: "TEST-HLN-0031" },
  { row: 32, fullName: "Prachi Mane", email: "prachi.mane@example.com", mobile: "0000000032", bloodGroup: "O-", address: "50, Gangapur Road", city: "Pune", hospitalName: "Lotus Multispeciality Hospital", licenseId: "TEST-LIC-0032", licenceNumber: "TEST-HLN-0032" },
  { row: 33, fullName: "Rahul Dawane", email: "rahul.dawane@example.com", mobile: "0000000033", bloodGroup: "A+", address: "57, MG Road", city: "Mumbai", hospitalName: "CityLife Hospital", licenseId: "TEST-LIC-0033", licenceNumber: "TEST-HLN-0033" },
  { row: 34, fullName: "Riya Sutar", email: "riya.sutar@example.com", mobile: "0000000034", bloodGroup: "A-", address: "64, Station Road", city: "Nagpur", hospitalName: "Aarogyam Medical Centre", licenseId: "TEST-LIC-0034", licenceNumber: "TEST-HLN-0034" },
  { row: 35, fullName: "Sameer Borkar", email: "sameer.borkar@example.com", mobile: "0000000035", bloodGroup: "B+", address: "71, Shivaji Nagar", city: "Aurangabad", hospitalName: "Sunrise Hospital", licenseId: "TEST-LIC-0035", licenceNumber: "TEST-HLN-0035" },
  { row: 36, fullName: "Shruti Mhatre", email: "shruti.mhatre@example.com", mobile: "0000000036", bloodGroup: "B-", address: "78, Nehru Chowk", city: "Kolhapur", hospitalName: "Shree Clinic & Hospital", licenseId: "TEST-LIC-0036", licenceNumber: "TEST-HLN-0036" },
  { row: 37, fullName: "Tejas Naik", email: "tejas.naik@example.com", mobile: "0000000037", bloodGroup: "AB+", address: "85, Panchavati", city: "Thane", hospitalName: "GreenCross Hospital", licenseId: "TEST-LIC-0037", licenceNumber: "TEST-HLN-0037" },
  { row: 38, fullName: "Vaidehi Chaudhari", email: "vaidehi.chaudhari@example.com", mobile: "0000000038", bloodGroup: "AB-", address: "92, Indira Nagar", city: "Ahmednagar", hospitalName: "Lifeline General Hospital", licenseId: "TEST-LIC-0038", licenceNumber: "TEST-HLN-0038" },
  { row: 39, fullName: "Varun Raut", email: "varun.raut@example.com", mobile: "0000000039", bloodGroup: "O+", address: "99, CIDCO", city: "Jalgaon", hospitalName: "Harmony Hospital", licenseId: "TEST-LIC-0039", licenceNumber: "TEST-HLN-0039" },
  { row: 40, fullName: "Ayesha Lohar", email: "ayesha.lohar@example.com", mobile: "0000000040", bloodGroup: "O-", address: "106, Deccan Road", city: "Satara", hospitalName: "MetroCare Hospital", licenseId: "TEST-LIC-0040", licenceNumber: "TEST-HLN-0040" },
  { row: 41, fullName: "Aniket Agrawal", email: "aniket.agrawal@example.com", mobile: "0000000041", bloodGroup: "A+", address: "113, College Road", city: "Nashik", hospitalName: "Sahyadri Care Hospital", licenseId: "TEST-LIC-0041", licenceNumber: "TEST-HLN-0041" },
  { row: 42, fullName: "Pallavi Kshirsagar", email: "pallavi.kshirsagar@example.com", mobile: "0000000042", bloodGroup: "A-", address: "120, Gangapur Road", city: "Pune", hospitalName: "Lotus Multispeciality Hospital", licenseId: "TEST-LIC-0042", licenceNumber: "TEST-HLN-0042" },
  { row: 43, fullName: "Siddharth Tambe", email: "siddharth.tambe@example.com", mobile: "0000000043", bloodGroup: "B+", address: "127, MG Road", city: "Mumbai", hospitalName: "CityLife Hospital", licenseId: "TEST-LIC-0043", licenceNumber: "TEST-HLN-0043" },
  { row: 44, fullName: "Sneha Dixit", email: "sneha.dixit@example.com", mobile: "0000000044", bloodGroup: "B-", address: "134, Station Road", city: "Nagpur", hospitalName: "Aarogyam Medical Centre", licenseId: "TEST-LIC-0044", licenceNumber: "TEST-HLN-0044" },
  { row: 45, fullName: "Vivek Bajaj", email: "vivek.bajaj@example.com", mobile: "0000000045", bloodGroup: "AB+", address: "141, Shivaji Nagar", city: "Aurangabad", hospitalName: "Sunrise Hospital", licenseId: "TEST-LIC-0045", licenceNumber: "TEST-HLN-0045" },
  { row: 46, fullName: "Ira Gandhi", email: "ira.gandhi@example.com", mobile: "0000000046", bloodGroup: "AB-", address: "148, Nehru Chowk", city: "Kolhapur", hospitalName: "Shree Clinic & Hospital", licenseId: "TEST-LIC-0046", licenceNumber: "TEST-HLN-0046" },
  { row: 47, fullName: "Madhav Dandekar", email: "madhav.dandekar@example.com", mobile: "0000000047", bloodGroup: "O+", address: "155, Panchavati", city: "Thane", hospitalName: "GreenCross Hospital", licenseId: "TEST-LIC-0047", licenceNumber: "TEST-HLN-0047" },
  { row: 48, fullName: "Nandini Purohit", email: "nandini.purohit@example.com", mobile: "0000000048", bloodGroup: "O-", address: "162, Indira Nagar", city: "Ahmednagar", hospitalName: "Lifeline General Hospital", licenseId: "TEST-LIC-0048", licenceNumber: "TEST-HLN-0048" },
  { row: 49, fullName: "Pranav Inamdar", email: "pranav.inamdar@example.com", mobile: "0000000049", bloodGroup: "A+", address: "169, CIDCO", city: "Jalgaon", hospitalName: "Harmony Hospital", licenseId: "TEST-LIC-0049", licenceNumber: "TEST-HLN-0049" },
  { row: 50, fullName: "Reva Pande", email: "reva.pande@example.com", mobile: "0000000050", bloodGroup: "A-", address: "176, Deccan Road", city: "Satara", hospitalName: "MetroCare Hospital", licenseId: "TEST-LIC-0050", licenceNumber: "TEST-HLN-0050" },
];

const PASSWORD = "123456";
const results = [];
let bloodGroupColumnMissing = false;

for (const rec of records) {
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    let userId = null;
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: rec.email,
      password: PASSWORD,
      options: {
        data: {
          full_name: rec.fullName,
          role: "hospital",
        },
      },
    });

    if (authError) {
      if (authError.message.toLowerCase().includes("already registered")) {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: rec.email,
          password: PASSWORD,
        });
        if (signInError || !signInData.user) {
          throw new Error(`Already registered & sign-in failed: ${signInError?.message}`);
        }
        userId = signInData.user.id;
      } else {
        throw new Error(`Auth signUp failed: ${authError.message}`);
      }
    } else if (!authData.user) {
      throw new Error("Auth signUp returned no user");
    } else {
      userId = authData.user.id;
      if (!authData.session) {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: rec.email,
          password: PASSWORD,
        });
        if (signInErr) {
          throw new Error(`No session after signUp & signIn failed: ${signInErr.message}`);
        }
      }
    }

    // Check / insert profile
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", userId)
      .maybeSingle();

    if (!existingProfile) {
      const { error: profileError } = await supabase.from("profiles").insert({
        id: userId,
        full_name: rec.fullName,
        email: rec.email,
        mobile: rec.mobile,
        role: "hospital",
        address: rec.address,
        city: rec.city,
      });
      if (profileError) throw new Error(`Profile insert failed: ${profileError.message}`);
    }

    // Check existing hospital
    const { data: existingHospital } = await supabase
      .from("hospitals")
      .select("id, licence_document_path")
      .eq("user_id", userId)
      .maybeSingle();

    let licenceDocumentPath = existingHospital?.licence_document_path ?? null;

    if (!licenceDocumentPath) {
      const filePath = `${userId}/${Date.now()}-hospital-licence.jpg`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("hospital-licences")
        .upload(filePath, licenceBuffer, {
          contentType: "image/jpeg",
          upsert: false,
        });
      if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`);
      licenceDocumentPath = uploadData.path;
    }

    if (!existingHospital) {
      const basePayload = {
        user_id: userId,
        hospital_name: rec.hospitalName,
        registration_license_id: rec.licenseId,
        licence_number: rec.licenceNumber,
        licence_document_path: licenceDocumentPath,
        blood_groups_available: [rec.bloodGroup],
        verification_status: "pending",
      };

      let hospitalError = null;
      if (!bloodGroupColumnMissing) {
        const res = await supabase.from("hospitals").insert({
          ...basePayload,
          blood_group: rec.bloodGroup,
        });
        hospitalError = res.error;
        if (
          hospitalError &&
          hospitalError.message.toLowerCase().includes("blood_group")
        ) {
          bloodGroupColumnMissing = true;
          const retry = await supabase.from("hospitals").insert(basePayload);
          hospitalError = retry.error;
        }
      } else {
        const retry = await supabase.from("hospitals").insert(basePayload);
        hospitalError = retry.error;
      }

      if (hospitalError) throw new Error(`Hospital insert failed: ${hospitalError.message}`);
    } else if (!existingHospital.licence_document_path && licenceDocumentPath) {
      const { error: updErr } = await supabase
        .from("hospitals")
        .update({ licence_document_path: licenceDocumentPath })
        .eq("id", existingHospital.id);
      if (updErr) throw new Error(`Hospital update failed: ${updErr.message}`);
    }

    results.push({ row: rec.row, email: rec.email, hospital: rec.hospitalName, bloodGroup: rec.bloodGroup, status: "OK" });
    console.log(`OK row ${rec.row}: ${rec.fullName} (${rec.email}) [${rec.bloodGroup}] -> ${rec.hospitalName}`);
  } catch (err) {
    results.push({ row: rec.row, email: rec.email, hospital: rec.hospitalName, status: "ERROR", error: err.message });
    console.error(`ERROR row ${rec.row} (${rec.email}): ${err.message}`);
  }
}

console.log("\nSUMMARY:");
console.log(`Succeeded: ${results.filter((r) => r.status === "OK").length} / ${records.length}`);
console.log(`Failed: ${results.filter((r) => r.status === "ERROR").length} / ${records.length}`);
if (bloodGroupColumnMissing) {
  console.log("NOTE: public.hospitals.blood_group column was not yet present; blood_groups_available was saved for every record.");
}
if (results.some((r) => r.status === "ERROR")) {
  process.exitCode = 1;
}
