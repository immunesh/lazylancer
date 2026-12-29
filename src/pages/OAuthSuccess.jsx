import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";

import { getProfile } from "../redux/slices/profileSlice";
import { loginWithGoogle } from "../redux/slices/authSlice";
import { takeGoogleNonce } from "../utils/googleLogin";

const OAuthSuccess = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const started = useRef(false);

  useEffect(() => {
    // The code works only once, so it must not be sent twice.
    if (started.current) return;
    started.current = true;

    const finish = async () => {
      const res = await dispatch(
        loginWithGoogle({ code: searchParams.get("code"), nonce: takeGoogleNonce() })
      );
      if (loginWithGoogle.fulfilled.match(res)) {
        dispatch(getProfile());
        navigate("/", { replace: true });
      } else {
        navigate("/login?error=google_failed", { replace: true });
      }
    };
    finish();
  }, [dispatch, navigate, searchParams]);

  return <p className="text-white p-10">Logging you in...</p>;
};

export default OAuthSuccess;
