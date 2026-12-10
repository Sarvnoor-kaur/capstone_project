import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";

// Import Swiper styles
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import "./WellnessCarousel.css";

const MotionDiv = motion.div;

const WellnessCarousel = () => {
  const navigate = useNavigate();
  const wellnessCategories = [
    {
      id: 1,
      title: "Breathing Exercises",
      description: "Calm your mind with guided breathwork",
      image: "https://images.unsplash.com/photo-1447452001602-7090c7ab2db3?w=800&q=80",
      color: "#DCD6F7",
      icon: "💨",
    },
  ];

  return (
    <section className="wellness-carousel-section">
      <MotionDiv
        className="carousel-header"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <h2 className="carousel-title">Breathing Exercises</h2>
          <p className="carousel-subtitle">
            Choose a guided breathwork practice to calm your mind and reset.
          </p>
        </div>
        <button className="view-all-btn" onClick={() => navigate("/breathing")}>
          <span>View All</span>
          <ChevronRight size={20} />
        </button>
      </MotionDiv>

      <MotionDiv
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Swiper
          modules={[Navigation, Pagination, Autoplay]}
          spaceBetween={24}
          slidesPerView={1}
          navigation
          pagination={{ clickable: true }}
          autoplay={{
            delay: 4000,
            disableOnInteraction: false,
          }}
          breakpoints={{
            640: {
              slidesPerView: 2,
            },
            1024: {
              slidesPerView: 3,
            },
            1440: {
              slidesPerView: 4,
            },
          }}
          className="wellness-swiper"
        >
          {wellnessCategories.map((category) => (
            <SwiperSlide key={category.id}>
              <div
                className="wellness-card"
                onClick={() => navigate("/breathing")}
              >
                <div className="card-image-wrapper">
                  <img
                    src={category.image}
                    alt={category.title}
                    className="card-image"
                    loading="lazy"
                  />
                  <div
                    className="card-overlay"
                    style={{ background: `linear-gradient(180deg, transparent 0%, ${category.color} 100%)` }}
                  />
                  <div className="card-icon">{category.icon}</div>
                </div>
                <div className="card-content">
                  <h3 className="card-title">{category.title}</h3>
                  <p className="card-description">{category.description}</p>
                  <button className="card-action">
                    <span>Start Now</span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </MotionDiv>
    </section>
  );
};

export default WellnessCarousel;
